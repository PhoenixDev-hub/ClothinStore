import { createKeyvNonBlocking as createRedisKeyv } from '@keyv/redis';
import { CacheModule, type CacheOptions } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { createKeyv } from 'cacheable';
import { LoggerModule, PinoLogger } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CartModule } from './cart/cart.module';
import { AdminAuthModule } from './auth/admin-auth.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { validateEnv } from './config/env.validation';
import {
  LOG_REDACT_CENSOR,
  LOG_REDACT_PATHS,
  serializeRequest,
} from './config/logging';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { HealthModule } from './health/health.module';
import { UploadModule } from './upload/upload.module';
import { getRedisUrl } from './config/redis';
import { RedisThrottlerModule } from './config/redis-throttler.module';
import { RedisThrottlerStorage } from './config/throttler-storage';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        pinoHttp: {
          level: configService.get<string>('LOG_LEVEL', 'info'),
          serializers: { req: serializeRequest },
          redact: {
            paths: LOG_REDACT_PATHS,
            censor: LOG_REDACT_CENSOR,
          },
        },
      }),
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService, PinoLogger],
      useFactory: async (configService: ConfigService, logger: PinoLogger) => {
        const ttl = 60_000;
        const url = getRedisUrl(configService);

        const memory = createKeyv();
        let redis: ReturnType<typeof createRedisKeyv>;
        try {
          redis = createRedisKeyv(url, { connectionTimeout: 1500 });
        } catch {
          logger.warn('Redis indisponível; usando cache em memória');
          return { stores: [memory], ttl } as unknown as CacheOptions;
        }

        const client = (
          redis.store as unknown as {
            client?: { connect: () => Promise<unknown> };
          }
        ).client;

        const redisAvailable = await Promise.race([
          (client?.connect() ?? Promise.reject(new Error('sem client')))
            .then(() => true)
            .catch(() => false),
          new Promise<boolean>((resolve) =>
            setTimeout(() => resolve(false), 1500),
          ),
        ]);

        if (!redisAvailable) {
          logger.warn('Redis indisponível; usando cache em memória');
          await redis.disconnect();
          return { stores: [memory], ttl } as unknown as CacheOptions;
        }

        return {
          stores: [memory, redis],
          ttl,
        } as unknown as CacheOptions;
      },
    }),
    ThrottlerModule.forRootAsync({
      imports: [RedisThrottlerModule],
      inject: [RedisThrottlerStorage],
      useFactory: (storage: RedisThrottlerStorage) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }],
        storage,
      }),
    }),
    PrismaModule,
    AdminAuthModule,
    ProductsModule,
    CartModule,
    UploadModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
