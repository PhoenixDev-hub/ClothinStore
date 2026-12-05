import type Redis from 'ioredis';
import { RedisThrottlerStorage } from './throttler-storage';

const redisMock = (evalResult: jest.Mock) =>
  ({
    eval: evalResult,
    disconnect: jest.fn(),
  }) as unknown as Pick<Redis, 'eval' | 'disconnect'>;

describe('RedisThrottlerStorage', () => {
  it('returns the counters produced by the redis script', async () => {
    const evalMock = jest.fn().mockResolvedValue([3, 42, 0, 0]);
    const storage = new RedisThrottlerStorage(redisMock(evalMock));

    const record = await storage.increment(
      'hashed-key',
      60_000,
      5,
      60_000,
      'default',
    );

    expect(record).toEqual({
      totalHits: 3,
      timeToExpire: 42,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
    expect(evalMock).toHaveBeenCalledWith(
      expect.stringContaining('INCR'),
      2,
      'throttle:hits:hashed-key',
      'throttle:block:hashed-key',
      60_000,
      5,
      60_000,
    );
  });

  it('reports the block when the limit is exceeded', async () => {
    const storage = new RedisThrottlerStorage(
      redisMock(jest.fn().mockResolvedValue([6, 60, 1, 60])),
    );

    await expect(
      storage.increment('hashed-key', 60_000, 5, 60_000, 'default'),
    ).resolves.toMatchObject({ isBlocked: true, timeToBlockExpire: 60 });
  });

  it('falls back to in-memory limits when redis is unavailable', async () => {
    const onFallback = jest.fn();
    const storage = new RedisThrottlerStorage(
      redisMock(jest.fn().mockRejectedValue(new Error('redis down'))),
      onFallback,
    );

    const first = await storage.increment(
      'hashed-key',
      60_000,
      1,
      60_000,
      'default',
    );
    const second = await storage.increment(
      'hashed-key',
      60_000,
      1,
      60_000,
      'default',
    );

    expect(first.isBlocked).toBe(false);
    expect(second.isBlocked).toBe(true);
    expect(onFallback).toHaveBeenCalledTimes(1);
  });
});
