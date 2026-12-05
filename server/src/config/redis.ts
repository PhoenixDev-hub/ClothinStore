import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export function createRedisClient(config: ConfigService): Redis {
  const redis = new Redis({
    host: config.getOrThrow<string>('REDIS_HOST'),
    port: Number(config.getOrThrow<number>('REDIS_PORT')),
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => Math.min(times * 200, 1000),
  });
  redis.on('error', () => undefined);
  return redis;
}
