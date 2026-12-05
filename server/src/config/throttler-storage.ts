import { OnModuleDestroy } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageService } from '@nestjs/throttler';
import type Redis from 'ioredis';

const KEY_PREFIX = 'throttle:';

// shortcut: janela fixa por chave (TTL), não deslizante hit a hit; revisar se
// o limite precisar ser exato na virada da janela.
// Conta e bloqueia de forma atômica para funcionar com várias instâncias.
const INCREMENT_SCRIPT = `
local hitsKey = KEYS[1]
local blockKey = KEYS[2]
local ttl = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local blockDuration = tonumber(ARGV[3])

local blockTtl = redis.call('PTTL', blockKey)
if blockTtl > 0 then
  local blockedHits = tonumber(redis.call('GET', hitsKey) or '0')
  local remaining = math.max(1, math.ceil(blockTtl / 1000))
  return { blockedHits, remaining, 1, remaining }
end

local total = redis.call('INCR', hitsKey)
local hitsTtl = redis.call('PTTL', hitsKey)
if hitsTtl < 0 then
  redis.call('PEXPIRE', hitsKey, ttl)
  hitsTtl = ttl
end

if blockDuration > 0 and total > limit then
  redis.call('SET', blockKey, '1', 'PX', blockDuration)
  return { total, math.ceil(hitsTtl / 1000), 1, math.ceil(blockDuration / 1000) }
end

return { total, math.ceil(hitsTtl / 1000), 0, 0 }
`;

type IncrementResult = [number, number, number, number];
type ThrottlerStorageRecord = Awaited<
  ReturnType<ThrottlerStorage['increment']>
>;

export class RedisThrottlerStorage
  implements ThrottlerStorage, OnModuleDestroy
{
  private readonly fallback = new ThrottlerStorageService();
  private fallbackNotified = false;

  constructor(
    private readonly redis: Pick<Redis, 'eval' | 'disconnect'>,
    private readonly onFallback: () => void = () => undefined,
  ) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    try {
      const [totalHits, timeToExpire, isBlocked, timeToBlockExpire] = (
        (await this.redis.eval(
          INCREMENT_SCRIPT,
          2,
          `${KEY_PREFIX}hits:${key}`,
          `${KEY_PREFIX}block:${key}`,
          ttl,
          limit,
          blockDuration,
        )) as number[]
      ).map(Number) as IncrementResult;

      return {
        totalHits,
        timeToExpire,
        isBlocked: isBlocked === 1,
        timeToBlockExpire,
      };
    } catch {
      if (!this.fallbackNotified) {
        this.fallbackNotified = true;
        this.onFallback();
      }
      return this.fallback.increment(
        key,
        ttl,
        limit,
        blockDuration,
        throttlerName,
      );
    }
  }

  onModuleDestroy(): void {
    this.fallback.onApplicationShutdown();
    this.redis.disconnect();
  }
}
