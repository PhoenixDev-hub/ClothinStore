import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const options = {
  lazyConnect: true,
  connectTimeout: 2000,
  maxRetriesPerRequest: 1,
  retryStrategy: (times: number) => Math.min(times * 200, 1000),
};

function localUrl(config: ConfigService): string {
  return `redis://${config.get<string>('REDIS_HOST', 'localhost')}:${Number(
    config.get<number>('REDIS_PORT', 6379),
  )}`;
}

// Upstash não usa path; um path não numérico (ex.: /redis) quebra o node-redis
// usado pelo cache. Normaliza e cai para o Redis local se a URL for inválida.
function normalizeUpstashUrl(url: string, config: ConfigService): string {
  try {
    const parsed = new URL(url);
    if (parsed.pathname !== '/' && !/^\/\d+$/.test(parsed.pathname)) {
      parsed.pathname = '';
    }
    return parsed.toString();
  } catch {
    return localUrl(config);
  }
}

export function getRedisUrl(config: ConfigService): string {
  const upstashUrl = config.get<string>('UPSTASH_REDIS_URL');
  return upstashUrl
    ? normalizeUpstashUrl(upstashUrl, config)
    : localUrl(config);
}

export function createRedisClient(config: ConfigService): Redis {
  const redis = new Redis(getRedisUrl(config), options);
  redis.on('error', () => undefined);
  return redis;
}
