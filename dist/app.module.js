"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const throttler_1 = require("@nestjs/throttler");
const typeorm_1 = require("@nestjs/typeorm");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const audit_module_1 = require("./audit/audit.module");
const auth_module_1 = require("./auth/auth.module");
const collections_module_1 = require("./collections/collections.module");
const configuration_1 = __importDefault(require("./config/configuration"));
const validation_1 = require("./config/validation");
const content_module_1 = require("./content/content.module");
const entries_module_1 = require("./entries/entries.module");
const health_module_1 = require("./health/health.module");
const locales_module_1 = require("./locales/locales.module");
const media_module_1 = require("./media/media.module");
const permissions_module_1 = require("./permissions/permissions.module");
const settings_module_1 = require("./settings/settings.module");
const users_module_1 = require("./users/users.module");
const webhooks_module_1 = require("./webhooks/webhooks.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                load: [configuration_1.default],
                validationSchema: validation_1.envValidationSchema,
            }),
            throttler_1.ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
            typeorm_1.TypeOrmModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => ({
                    type: 'postgres',
                    host: config.get('database.host', 'localhost'),
                    port: config.get('database.port', 5432),
                    username: config.get('database.username', 'postgres'),
                    password: config.get('database.password', 'postgres'),
                    database: config.get('database.database', 'cms_service'),
                    autoLoadEntities: true,
                    synchronize: false,
                }),
            }),
            health_module_1.HealthModule,
            users_module_1.UsersModule,
            auth_module_1.AuthModule,
            locales_module_1.LocalesModule,
            collections_module_1.CollectionsModule,
            entries_module_1.EntriesModule,
            content_module_1.ContentModule,
            media_module_1.MediaModule,
            permissions_module_1.PermissionsModule,
            settings_module_1.SettingsModule,
            webhooks_module_1.WebhooksModule,
            audit_module_1.AuditModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [app_service_1.AppService, { provide: core_1.APP_GUARD, useClass: throttler_1.ThrottlerGuard }],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map