import { Module, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { ApiToken } from './api-token.entity';
import { ApiTokensController } from './api-tokens.controller';
import { ApiTokensService } from './api-tokens.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CmsAuthGuard } from './cms-auth.guard';
import { JwtStrategy } from './jwt.strategy';
import { OptionalCmsAuthGuard } from './optional-cms-auth.guard';
import { RefreshToken } from './refresh-token.entity';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    forwardRef(() => SettingsModule),
    PassportModule,
    TypeOrmModule.forFeature([RefreshToken, ApiToken]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.secret', 'change-me-in-production'),
        signOptions: {
          expiresIn: config.get<string>(
            'jwt.expiresIn',
            '15m',
          ) as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  controllers: [AuthController, ApiTokensController],
  providers: [
    AuthService,
    JwtStrategy,
    ApiTokensService,
    CmsAuthGuard,
    OptionalCmsAuthGuard,
  ],
  exports: [
    AuthService,
    JwtModule,
    UsersModule,
    ApiTokensService,
    CmsAuthGuard,
    OptionalCmsAuthGuard,
  ],
})
export class AuthModule {}
