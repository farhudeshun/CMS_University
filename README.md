# CMS Service

An original headless CMS API built with NestJS, TypeORM and PostgreSQL. It is modeled on the practices used by mature content platforms: typed collections, draft/publish, revisions, localization, a media library, role permissions, API tokens, webhooks and a public delivery API.

## Features

- **Collections** — define content types and fields (`string`, `richtext`, `media`, `relation`, `uid`, …)
- **Entries** — draft / published / archived lifecycle, scheduled publishing, preview tokens
- **Revisions** — every change is versioned and restorable
- **Locales** — per-entry localization with a default locale
- **Delivery API** — public read access to published content, with `populate` and preview
- **Compatibility API** — `/v1/content`, `/v1/categories`, `/v1/tags` still work for post-style clients
- **Media library** — magic-byte validated uploads, folders, alt/caption, local disk or MinIO
- **Auth** — JWT + rotating refresh tokens, invite-only users by default, hashed API tokens
- **RBAC** — admin / editor / author plus per-collection permission rows and ownership scopes
- **Ops** — webhooks with HMAC signatures, audit log, health checks, rate limits, Swagger

## Quick start

```bash
npm install
docker compose up -d db minio
cp .env.example .env
npm run db:setup
npm run start:dev
npm run web:dev
```

- Public site: http://localhost:5173
- Admin desk: http://localhost:5173/admin
- API: http://localhost:30000/v1 (or whatever `PORT` is set to)
- Swagger: http://localhost:30000/api/docs
- Health: http://localhost:30000/v1/health
- Seeded admin: `admin@example.com` / `admin12345` — change it

## Core routes

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/v1/auth/login` | — | Access + refresh tokens |
| GET | `/v1/collections` | JWT/API token | List content types |
| POST | `/v1/collections` | admin | Create a content type |
| GET/POST | `/v1/collections/:slug/entries` | JWT/API token | Manage entries |
| POST | `/v1/collections/:slug/entries/:id/publish` | JWT/API token | Publish |
| GET | `/v1/collections/:slug/entries/:id/revisions` | JWT/API token | History |
| POST | `/v1/collections/:slug/entries/:id/preview-token` | JWT/API token | Draft preview |
| GET | `/v1/delivery/:collection` | — | Published entries |
| GET | `/v1/delivery/:collection/:slug?preview=` | — | Published entry or preview |
| POST | `/v1/media/upload` | JWT/API token | Upload asset |
| POST | `/v1/api-tokens` | admin | Machine credentials |
| POST | `/v1/webhooks` | admin | Event subscriptions |
| GET | `/v1/audit-logs` | admin | Audit trail |

## Example

```bash
TOKEN=$(curl -s localhost:30000/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"admin12345"}' | jq -r .accessToken)

curl -s localhost:30000/v1/collections/posts/entries \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"data":{"title":"Hello","body":"First post"}}'

# after publish:
curl -s localhost:30000/v1/delivery/posts/hello
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run start:dev` | Watch-mode API server |
| `npm run web:dev` | Public site + admin UI |
| `npm run web:build` | Build the frontend |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests |
| `npm run db:setup` | Migrate + seed |

## Security notes

- Public registration is off unless `allowPublicRegistration` is enabled in settings.
- Uploads are checked by file signature, not only the client MIME type. SVG is rejected.
- API tokens are stored hashed and shown only once at creation.
- Refresh-token reuse revokes every session for that user.
# CMS_University
