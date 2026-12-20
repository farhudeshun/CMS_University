"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const helmet_1 = __importDefault(require("helmet"));
const fs_1 = require("fs");
const path_1 = require("path");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const config = app.get(config_1.ConfigService);
    app.use((0, helmet_1.default)({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
    }));
    app.enableCors({
        origin: config.get('corsOrigin', '*'),
        credentials: true,
    });
    app.enableVersioning({ type: common_1.VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.useStaticAssets((0, path_1.join)(process.cwd(), config.get('uploadDir', './uploads')), {
        prefix: '/uploads/',
    });
    const swaggerConfig = new swagger_1.DocumentBuilder()
        .setTitle('CMS Service API')
        .setDescription('Headless CMS with collections, drafts, revisions, locales, media, webhooks and delivery APIs')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
    swagger_1.SwaggerModule.setup('api/docs', app, document);
    const webDist = (0, path_1.join)(process.cwd(), 'web', 'dist');
    if ((0, fs_1.existsSync)(webDist)) {
        app.useStaticAssets(webDist);
        const http = app.getHttpAdapter().getInstance();
        http.use((req, res, next) => {
            if (req.method !== 'GET')
                return next();
            if (req.path.startsWith('/v1') ||
                req.path.startsWith('/api') ||
                req.path.startsWith('/uploads')) {
                return next();
            }
            res.sendFile((0, path_1.join)(webDist, 'index.html'));
        });
    }
    const port = config.get('port', 30000);
    await app.listen(port, '0.0.0.0');
    console.log(`Application is running on: http://localhost:${port}`);
    console.log(`Swagger docs:        http://localhost:${port}/api/docs`);
    console.log(`Health check:        http://localhost:${port}/v1/health`);
    console.log(`Public site:         http://localhost:${port}/`);
    console.log(`Admin desk:          http://localhost:${port}/admin`);
}
void bootstrap();
//# sourceMappingURL=main.js.map