import { ConfigService } from '@nestjs/config';
import { getRedisUrl } from './redis';

describe('getRedisUrl', () => {
  it('uses UPSTASH_REDIS_URL when configured', () => {
    const config = new ConfigService({
      UPSTASH_REDIS_URL: 'rediss://default:secret@example.upstash.io:6379',
    });

    expect(getRedisUrl(config)).toBe(
      'rediss://default:secret@example.upstash.io:6379',
    );
  });

  it('drops a non-numeric path from the Upstash URL', () => {
    const config = new ConfigService({
      UPSTASH_REDIS_URL:
        'rediss://default:secret@example.upstash.io:6379/redis',
    });

    expect(getRedisUrl(config)).toBe(
      'rediss://default:secret@example.upstash.io:6379',
    );
  });

  it('falls back to the local settings when the Upstash URL is invalid', () => {
    const config = new ConfigService({
      UPSTASH_REDIS_URL: 'rediss://[invalid',
      REDIS_HOST: 'redis',
      REDIS_PORT: 6380,
    });

    expect(getRedisUrl(config)).toBe('redis://redis:6380');
  });

  it('falls back to the local REDIS_HOST and REDIS_PORT', () => {
    const config = new ConfigService({
      REDIS_HOST: 'redis',
      REDIS_PORT: 6380,
    });

    expect(getRedisUrl(config)).toBe('redis://redis:6380');
  });
});
