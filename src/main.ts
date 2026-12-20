import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );
  app.enableCors({
    origin: config.get<string>('corsOrigin', '*'),
    credentials: true,
  });

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useStaticAssets(
    join(process.cwd(), config.get('uploadDir', './uploads')),
    {
      prefix: '/uploads/',
    },
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('CMS Service API')
    .setDescription(
      'Headless CMS with collections, drafts, revisions, locales, media, webhooks and delivery APIs',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const webDist = join(process.cwd(), 'web', 'dist');
  if (existsSync(webDist)) {
    app.useStaticAssets(webDist);
    const http = app.getHttpAdapter().getInstance();
    http.use((req: { method: string; path: string }, res: { sendFile: (path: string) => void }, next: () => void) => {
      if (req.method !== 'GET') return next();
      if (
        req.path.startsWith('/v1') ||
        req.path.startsWith('/api') ||
        req.path.startsWith('/uploads')
      ) {
        return next();
      }
      res.sendFile(join(webDist, 'index.html'));
    });
  }

  const port = config.get<number>('port', 30000);
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger docs:        http://localhost:${port}/api/docs`);
  console.log(`Health check:        http://localhost:${port}/v1/health`);
  console.log(`Public site:         http://localhost:${port}/`);
  console.log(`Admin desk:          http://localhost:${port}/admin`);
}
void bootstrap();
