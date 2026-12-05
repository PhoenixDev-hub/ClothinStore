import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminApiKeyGuard } from '../common/guards/admin-api-key.guard';
import { createRedisClient } from '../config/redis';
import { ADMIN_REDIS_CLIENT, AdminAuthService } from './admin-auth.service';
import { AdminAuthController } from './admin-auth.controller';

@Global()
@Module({
  controllers: [AdminAuthController],
  providers: [
    {
      provide: ADMIN_REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: createRedisClient,
    },
    AdminAuthService,
    AdminApiKeyGuard,
  ],
  exports: [AdminAuthService, AdminApiKeyGuard],
})
export class AdminAuthModule {}
