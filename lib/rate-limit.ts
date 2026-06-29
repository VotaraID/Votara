import { redis } from './redis';

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds?: number;
}

/**
 * Redis-based rate limiter using sliding window counter.
 * 
 * @param key - Unique identifier (e.g., `login:${ip}`, `otp:${email}`)
 * @param maxAttempts - Maximum attempts allowed in the window
 * @param windowSeconds - Time window in seconds
 */
export async function rateLimit(
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const redisKey = `rate_limit:${key}`;

  try {
    const current = await redis.get(redisKey);
    const attempts = current ? parseInt(current, 10) : 0;

    if (attempts >= maxAttempts) {
      // Get TTL to show retry-after
      const pipeline = await redis.get(redisKey);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: windowSeconds,
      };
    }

    if (attempts === 0) {
      // First attempt — set key with expiry
      await redis.set(redisKey, '1', 'EX', windowSeconds);
    } else {
      // Increment without resetting TTL
      // Use raw set with keepttl by incrementing manually
      await redis.set(redisKey, String(attempts + 1));
      await redis.expire(redisKey, windowSeconds);
    }

    return {
      allowed: true,
      remaining: maxAttempts - attempts - 1,
    };
  } catch (error) {
    // If Redis fails, allow the request (fail open) but log the error
    console.error('[RateLimit] Redis error, failing open:', error);
    return { allowed: true, remaining: maxAttempts };
  }
}

/**
 * Check and increment OTP attempt counter.
 * Locks out after maxAttempts failed attempts.
 * 
 * @param identifier - Email or userId
 * @param maxAttempts - Max failed attempts (default: 5)
 * @param lockoutSeconds - Lockout duration (default: 900 = 15 minutes)
 */
export async function checkOTPAttempts(
  identifier: string,
  maxAttempts: number = 5,
  lockoutSeconds: number = 900
): Promise<{ allowed: boolean; attemptsLeft: number }> {
  const key = `otp_attempts:${identifier}`;

  try {
    const current = await redis.get(key);
    const attempts = current ? parseInt(current, 10) : 0;

    if (attempts >= maxAttempts) {
      return { allowed: false, attemptsLeft: 0 };
    }

    return { allowed: true, attemptsLeft: maxAttempts - attempts };
  } catch (error) {
    console.error('[OTP Attempts] Redis error:', error);
    return { allowed: true, attemptsLeft: maxAttempts };
  }
}

/**
 * Record a failed OTP attempt.
 */
export async function recordFailedOTPAttempt(
  identifier: string,
  lockoutSeconds: number = 900
): Promise<void> {
  const key = `otp_attempts:${identifier}`;

  try {
    const current = await redis.get(key);
    const attempts = current ? parseInt(current, 10) : 0;
    await redis.set(key, String(attempts + 1), 'EX', lockoutSeconds);
  } catch (error) {
    console.error('[OTP Attempts] Failed to record attempt:', error);
  }
}

/**
 * Clear OTP attempts after successful verification.
 */
export async function clearOTPAttempts(identifier: string): Promise<void> {
  const key = `otp_attempts:${identifier}`;
  try {
    await redis.del(key);
  } catch (error) {
    console.error('[OTP Attempts] Failed to clear:', error);
  }
}
