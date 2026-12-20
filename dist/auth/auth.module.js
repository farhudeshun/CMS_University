"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const passport_1 = require("@nestjs/passport");
const typeorm_1 = require("@nestjs/typeorm");
const settings_module_1 = require("../settings/settings.module");
const users_module_1 = require("../users/users.module");
const api_token_entity_1 = require("./api-token.entity");
const api_tokens_controller_1 = require("./api-tokens.controller");
const api_tokens_service_1 = require("./api-tokens.service");
const auth_controller_1 = require("./auth.controller");
const auth_service_1 = require("./auth.service");
const cms_auth_guard_1 = require("./cms-auth.guard");
const jwt_strategy_1 = require("./jwt.strategy");
const optional_cms_auth_guard_1 = require("./optional-cms-auth.guard");
const refresh_token_entity_1 = require("./refresh-token.entity");
let AuthModule = class AuthModule {
};
exports.AuthModule = AuthModule;
exports.AuthModule = AuthModule = __decorate([
    (0, common_1.Module)({
        imports: [
            (0, common_1.forwardRef)(() => users_module_1.UsersModule),
            (0, common_1.forwardRef)(() => settings_module_1.SettingsModule),
            passport_1.PassportModule,
            typeorm_1.TypeOrmModule.forFeature([refresh_token_entity_1.RefreshToken, api_token_entity_1.ApiToken]),
            jwt_1.JwtModule.registerAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => ({
                    secret: config.get('jwt.secret', 'change-me-in-production'),
                    signOptions: {
                        expiresIn: config.get('jwt.expiresIn', '15m'),
                    },
                }),
            }),
        ],
        controllers: [auth_controller_1.AuthController, api_tokens_controller_1.ApiTokensController],
        providers: [
            auth_service_1.AuthService,
            jwt_strategy_1.JwtStrategy,
            api_tokens_service_1.ApiTokensService,
            cms_auth_guard_1.CmsAuthGuard,
            optional_cms_auth_guard_1.OptionalCmsAuthGuard,
        ],
        exports: [
            auth_service_1.AuthService,
            jwt_1.JwtModule,
            users_module_1.UsersModule,
            api_tokens_service_1.ApiTokensService,
            cms_auth_guard_1.CmsAuthGuard,
            optional_cms_auth_guard_1.OptionalCmsAuthGuard,
        ],
    })
], AuthModule);
//# sourceMappingURL=auth.module.js.map