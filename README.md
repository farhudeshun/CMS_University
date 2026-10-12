# CMS Service

A production-ready content management API built with [NestJS](https://nestjs.com), TypeORM and PostgreSQL.

## Features

- **Auth** — register / login with bcrypt-hashed passwords, short-lived JWT access tokens (15m) and rotating refresh tokens (7d) with reuse detection
- **Roles (RBAC)** — `admin`, `editor`, `author` with a global-capable `RolesGuard`
- **Content** — articles with draft/published lifecycle, pagination, full-text-ish search, category & tag taxonomy (many-to-many)
- **Visibility rules** — anonymous callers only see published content; authenticated callers see drafts too
- **Media** — multipart upload (images/PDF/MP4, 10 MB limit), stored on disk and served at `/uploads/*`
- **Users** — self-service profile, admin user management
- **Ops** — `/v1/health` (DB ping), rate limiting, helmet, CORS, Joi-validated env config, structured Swagger docs
- **Database discipline** — schema managed exclusively by TypeORM migrations + idempotent seed script (no `synchronize`)
- **Docker** — multi-stage image + compose stack (app + Postgres 16)

## Quick start (local)

```bash
# 1. Install dependencies
npm install

# 2. Start Postgres (Docker)
docker compose up -d db

# 3. Configure environment
cp .env.example .env          # adjust if needed

# 4. Apply migrations + seed admin/taxonomy
npm run db:setup

# 5. Run in watch mode
npm run start:dev
```

> **Port note:** the compose file publishes Postgres on host port **5440**
> (container port stays 5432) to avoid clashing with other local Postgres
> containers. If 5432 is free on your machine you can change the mapping in
> `docker-compose.yml` and `DB_PORT` in `.env` back to `5432`.

- API: http://localhost:3000/v1/...
- Swagger: http://localhost:3000/api/docs
- Health: http://localhost:3000/v1/health
- Default admin (from seed): `admin@example.com` / `admin12345` — **change it**

## Full stack via Docker

```bash
JWT_SECRET=$(openssl rand -hex 32) docker compose up --build -d
```

Note: run migrations once against the db container before (or the app will
fail to find tables):

```bash
docker compose exec app node -e "console.log('app up')"
# from the host, with DB exposed on localhost:5432:
npm run db:setup
```

## API overview (all routes are under `/v1`)

| Method | Path                   | Auth      | Description |
|--------|------------------------|-----------|-------------|
| POST   | `/auth/register`       | —         | Create account (role: author) |
| POST   | `/auth/login`          | —         | Get access + refresh tokens |
| POST   | `/auth/refresh`        | —         | Rotate refresh token |
| POST   | `/auth/logout`         | —         | Revoke a refresh token |
| GET    | `/auth/me`             | JWT       | Current user |
| GET    | `/content`             | optional  | Paginated list (`?page&limit&status&category&tag&search`) |
| GET    | `/content/:slug`       | optional  | Read one |
| POST   | `/content`             | JWT       | Create (author+) |
| PUT    | `/content/:slug`       | JWT       | Update (editor+) |
| DELETE | `/content/:slug`       | JWT       | Delete (editor+) |
| GET    | `/categories`          | —         | List categories |
| POST/PUT/DELETE | `/categories...` | JWT | Manage (editor+) |
| GET    | `/tags`                | —         | List tags |
| POST/PUT/DELETE | `/tags...`     | JWT       | Manage (editor+) |
| POST   | `/media/upload`        | JWT       | Multipart upload (`file`) |
| GET    | `/media`               | JWT       | List media |
| DELETE | `/media/:id`           | JWT (admin) | Delete media |
| GET    | `/users/me`            | JWT       | Own profile |
| PUT    | `/users/me`            | JWT       | Update own profile |
| GET    | `/users`               | JWT admin | List users (paginated) |
| PATCH  | `/users/:id`           | JWT admin | Update name/role/password |
| DELETE | `/users/:id`           | JWT admin | Delete user |
| GET    | `/health`              | —         | Liveness + DB check |

### Example flow

```bash
# Login as seeded admin
TOKEN=$(curl -s localhost:3000/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"admin12345"}' | jq -r .accessToken)

# Create a category, tag, and a published article
curl -s localhost:3000/v1/categories -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"name":"News","slug":"news"}'

curl -s localhost:3000/v1/content -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Hello","slug":"hello","body":"First post","status":"published","categorySlugs":["news"]}'

# Anonymous read shows only published content
curl -s 'localhost:3000/v1/content?published=true' | jq .
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run start:dev` | Watch-mode dev server |
| `npm run build` | Compile to `dist/` |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests (needs a migrated + seeded DB) |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:generate <name>` | Generate migration from entity changes |
| `npm run db:revert` | Revert last migration |
| `npm run db:seed` | Idempotent seed (admin + taxonomy) |
| `npm run db:setup` | Migrate + seed in one step |

## Environment variables

See `.env.example`. Validation rules live in `src/config/validation.ts` —
the app **refuses to boot** on invalid config. `JWT_SECRET` is mandatory in
production.

## Project layout

```
src/
├── main.ts                 # bootstrap: helmet, CORS, versioning, Swagger, uploads
├── app.module.ts           # config, throttler, TypeORM, feature modules
├── config/                 # typed config + Joi schema
├── common/                 # roles decorator, roles guard
├── auth/                   # JWT + refresh-token rotation, strategies, guards
├── users/                  # profile + admin management
├── content/                # content, categories, tags
├── media/                  # upload + storage
├── health/                 # terminus checks
├── migrations/             # TypeORM migrations (schema source of truth)
├── data-source.ts          # CLI DataSource (migrations)
└── seed.ts                 # idempotent bootstrap data
```

## Security notes

- Access tokens are short-lived (15 min); refresh tokens are opaque, stored hashed (SHA-256), rotated on every use, and **all sessions are revoked if a rotated token is replayed**.
- Rate limits: global 100 req/min, auth endpoints 10–20 req/min.
- Uploads are restricted by MIME type and size; filenames are regenerated server-side.
- Passwords: bcrypt (cost 10). Never returned by any endpoint.
- Production checklist: set a strong `JWT_SECRET`, `NODE_ENV=production`, terminate TLS at a reverse proxy, and back up the `pgdata` volume.
