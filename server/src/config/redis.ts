import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const options = {
  lazyConnect: true,
  connectTimeout: 2000,
  maxRetriesPerRequest: 1,
  retryStrategy: (times: number) => Math.min(times * 200, 1000),
};

export function getRedisUrl(config: ConfigService): string {
  return (
    config.get<string>('UPSTASH_REDIS_URL') ??
    `redis://${config.get<string>('REDIS_HOST', 'localhost')}:${Number(
      config.get<number>('REDIS_PORT', 6379),
    )}`
  );
}

export function createRedisClient(config: ConfigService): Redis {
  const redis = new Redis(getRedisUrl(config), options);
  redis.on('error', () => undefined);
  return redis;
}
