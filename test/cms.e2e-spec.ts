/**
 * End-to-end test — requires a running PostgreSQL matching .env
 * (e.g. `docker compose up -d db` then `npm run db:setup`).
 */
/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('CMS (e2e)', () => {
  let app: INestApplication;
  let http: any;
  let accessToken: string;
  const slug = `e2e-${Date.now()}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
    http = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /v1/health reports database up', async () => {
    const res = await request(http).get('/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects public registration by default', async () => {
    await request(http)
      .post('/v1/auth/register')
      .send({
        email: `e2e-${Date.now()}@example.com`,
        password: 'password123',
      })
      .expect(403);
  });

  it('logs in with the seeded admin', async () => {
    const res = await request(http)
      .post('/v1/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL ?? 'admin@example.com',
        password: process.env.ADMIN_PASSWORD ?? 'admin12345',
      })
      .expect(201);

    expect(res.body.user.role).toBe('admin');
    accessToken = res.body.accessToken;
  });

  it('lists collections', async () => {
    const res = await request(http)
      .get('/v1/collections')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const collections = res.body as Array<{ slug: string }>;
    expect(collections.some((c) => c.slug === 'posts')).toBe(true);
  });

  it('creates a draft post and hides it from delivery', async () => {
    const created = await request(http)
      .post('/v1/collections/posts/entries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ data: { title: 'E2E Draft', slug, body: 'draft body' } })
      .expect(201);

    expect(created.body.status).toBe('draft');

    await request(http).get(`/v1/delivery/posts/${slug}`).expect(404);
  });

  it('publishes the post and exposes it on the delivery API', async () => {
    const list = await request(http)
      .get(`/v1/collections/posts/entries?slug=${slug}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const id = list.body.items[0].id;

    await request(http)
      .post(`/v1/collections/posts/entries/${id}/publish`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);

    const res = await request(http)
      .get(`/v1/delivery/posts/${slug}`)
      .expect(200);
    expect(res.body.data.slug).toBe(slug);
  });

  it('keeps the legacy content API working', async () => {
    const res = await request(http).get(`/v1/content/${slug}`).expect(200);
    expect(res.body.slug).toBe(slug);
  });

  it('rejects unauthenticated writes', async () => {
    await request(http)
      .post('/v1/collections/posts/entries')
      .send({ data: { title: 'Nope', slug: `nope-${Date.now()}` } })
      .expect(401);
  });
});
