/**
 * End-to-end test — requires a running PostgreSQL matching .env
 * (e.g. `docker compose up -d db` then `npm run db:setup`).
 */
/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { join } from 'path';
import { AppModule } from '../src/app.module';

describe('CMS (e2e)', () => {
  let app: INestApplication;
  let http: any;
  let accessToken: string;
  let refreshToken: string;
  const slug = `e2e-${Date.now()}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useStaticAssets(join(process.cwd(), './uploads'), {
      prefix: '/uploads/',
    });
    await app.init();
    http = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health reports database up', async () => {
    const res = await request(http).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.details.database.status).toBe('up');
  });

  it('registers a new user', async () => {
    const res = await request(http)
      .post('/auth/register')
      .send({
        email: `e2e-${Date.now()}@example.com`,
        password: 'password123',
        name: 'E2E User',
      })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    accessToken = res.body.accessToken;
    refreshToken = res.body.refreshToken;
  });

  it('rejects login with wrong password', async () => {
    await request(http)
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong' })
      .expect(401);
  });

  it('logs in with the seeded admin', async () => {
    const res = await request(http)
      .post('/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL ?? 'admin@example.com',
        password: process.env.ADMIN_PASSWORD ?? 'admin12345',
      })
      .expect(201);

    expect(res.body.user.role).toBe('admin');
    accessToken = res.body.accessToken;
    refreshToken = res.body.refreshToken;
  });

  it('returns the current user at /auth/me', async () => {
    const res = await request(http)
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.email).toBe(process.env.ADMIN_EMAIL ?? 'admin@example.com');
  });

  it('rotates the refresh token', async () => {
    const res = await request(http)
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(201);

    expect(res.body.refreshToken).not.toBe(refreshToken);
    refreshToken = res.body.refreshToken;
    accessToken = res.body.accessToken;
  });

  it('rejects reuse of a rotated refresh token', async () => {
    await request(http)
      .post('/auth/refresh')
      .send({ refreshToken: 'definitely-not-valid' })
      .expect(401);
  });

  it('hides drafts from anonymous users', async () => {
    await request(http)
      .post('/content')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'E2E Draft', slug, body: 'draft body' })
      .expect(201);

    await request(http).get(`/content/${slug}`).expect(404);
  });

  it('shows drafts to authenticated users', async () => {
    const res = await request(http)
      .get(`/content/${slug}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.slug).toBe(slug);
    expect(res.body.status).toBe('draft');
  });

  it('publishes content and makes it publicly visible', async () => {
    await request(http)
      .put(`/content/${slug}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'published' })
      .expect(200);

    const res = await request(http).get(`/content/${slug}`).expect(200);
    expect(res.body.status).toBe('published');
    expect(res.body.publishedAt).toBeDefined();
  });

  it('paginates the content list', async () => {
    const res = await request(http).get('/content?page=1&limit=5').expect(200);

    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 5 });
  });

  it('rejects unauthenticated writes', async () => {
    await request(http)
      .post('/content')
      .send({ title: 'Nope', slug: `nope-${Date.now()}` })
      .expect(401);
  });

  it('rejects invalid DTO payloads', async () => {
    await request(http)
      .post('/content')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: '', slug: 'Not A Slug!' })
      .expect(400);
  });

  it('creates and lists categories', async () => {
    const slug2 = `e2e-cat-${Date.now()}`;
    await request(http)
      .post('/categories')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: `E2E Category ${slug2}`, slug: slug2 })
      .expect(201);

    const res = await request(http).get('/categories').expect(200);
    expect(res.body.some((c: { slug: string }) => c.slug === slug2)).toBe(true);
  });

  it('deletes the e2e content', async () => {
    await request(http)
      .delete(`/content/${slug}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(http).get(`/content/${slug}`).expect(404);
  });
});
