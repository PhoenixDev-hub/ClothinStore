import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PinoLogger } from 'nestjs-pino';
import { createRedisClient } from './redis';
import { RedisThrottlerStorage } from './throttler-storage';

@Module({
  providers: [
    {
      provide: RedisThrottlerStorage,
      inject: [ConfigService, PinoLogger],
      useFactory: (configService: ConfigService, logger: PinoLogger) =>
        new RedisThrottlerStorage(createRedisClient(configService), () =>
          logger.warn('Redis indisponível; rate limit em memória'),
        ),
    },
  ],
  exports: [RedisThrottlerStorage],
})
export class RedisThrottlerModule {}
