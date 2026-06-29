import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { randomInt } from 'crypto';

// SECURITY: No fallback — JWT_SECRET MUST be set via environment variable
if (!process.env.JWT_SECRET) {
  throw new Error('[FATAL] JWT_SECRET environment variable is not set. Cannot start application.');
}

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);

/**
 * Generate a cryptographically secure 6-digit OTP.
 * Uses crypto.randomInt() instead of Math.random() for security.
 */
export const generateOTP = (): string => {
  return randomInt(100000, 999999).toString();
};

export async function createSession(userId: string, role: string, rememberMe: boolean = false) {
  const expiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000));
  
  const accessToken = await new SignJWT({ userId, role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(JWT_SECRET);

  const cookieStore = await cookies();
  cookieStore.set('session', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    expires: expiresAt,
    sameSite: 'lax',
    path: '/',
  });
}

export async function verifySession() {
  const cookieStore = await cookies();
  const session = cookieStore.get('session')?.value;
  
  if (!session) return null;

  try {
    const { payload } = await jwtVerify(session, JWT_SECRET, {
      algorithms: ['HS256'],
    });
    return payload as { userId: string; role: string; exp: number };
  } catch (error) {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}

export async function createPending2FASession(userId: string, role: string, rememberMe: boolean = false) {
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins
  
  const accessToken = await new SignJWT({ userId, role, rememberMe })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(JWT_SECRET);

  const cookieStore = await cookies();
  cookieStore.set('2fa_pending', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    expires: expiresAt,
    sameSite: 'lax',
    path: '/',
  });
}

export async function verifyPending2FASession() {
  const cookieStore = await cookies();
  const session = cookieStore.get('2fa_pending')?.value;
  
  if (!session) return null;

  try {
    const { payload } = await jwtVerify(session, JWT_SECRET, {
      algorithms: ['HS256'],
    });
    return payload as { userId: string; role: string; rememberMe: boolean; exp: number };
  } catch (error) {
    return null;
  }
}

export async function destroyPending2FASession() {
  const cookieStore = await cookies();
  cookieStore.delete('2fa_pending');
}
