import Redis from 'ioredis';

let redisClient: Redis | null = null;

function getRedisClient(): Redis {
  if (redisClient) return redisClient;
  
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  redisClient = new Redis(redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
    // Redis Cloud uses TLS (rediss://) — ioredis handles this automatically
    // but we need to explicitly allow self-signed certs for some providers
    tls: redisUrl.startsWith('rediss://') ? { rejectUnauthorized: false } : undefined,
  });

  redisClient.on('error', (err) => {
    // Log tapi jangan crash saat build-time
    console.error('[Redis] Connection error:', err.message);
  });

  return redisClient;
}

export const redis = {
  set: (key: string, value: string, ...args: any[]) => getRedisClient().set(key, value, ...args),
  get: (key: string) => getRedisClient().get(key),
  del: (key: string) => getRedisClient().del(key),
  expire: (key: string, seconds: number) => getRedisClient().expire(key, seconds),
};
