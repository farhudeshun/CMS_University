import { MigrationInterface, QueryRunner } from 'typeorm';

export class CmsPlatform1792000000000 implements MigrationInterface {
  name = 'CmsPlatform1792000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isActive" boolean NOT NULL DEFAULT true`,
    );

    await queryRunner.query(
      `CREATE TABLE "locales" ("id" SERIAL NOT NULL, "code" character varying NOT NULL, "name" character varying NOT NULL, "isDefault" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_locales_code" UNIQUE ("code"), CONSTRAINT "PK_locales" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."collections_kind_enum" AS ENUM('collection', 'single')`,
    );
    await queryRunner.query(
      `CREATE TABLE "collections" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, "description" text NOT NULL DEFAULT '', "kind" "public"."collections_kind_enum" NOT NULL DEFAULT 'collection', "draftAndPublish" boolean NOT NULL DEFAULT true, "localized" boolean NOT NULL DEFAULT true, "fields" jsonb NOT NULL DEFAULT '[]', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_collections_slug" UNIQUE ("slug"), CONSTRAINT "PK_collections" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."entries_status_enum" AS ENUM('draft', 'published', 'archived')`,
    );
    await queryRunner.query(
      `CREATE TABLE "entries" ("id" SERIAL NOT NULL, "collectionId" integer NOT NULL, "locale" character varying NOT NULL DEFAULT 'en', "slug" character varying, "status" "public"."entries_status_enum" NOT NULL DEFAULT 'draft', "data" jsonb NOT NULL DEFAULT '{}', "publishedData" jsonb, "authorId" integer, "publishedAt" TIMESTAMP WITH TIME ZONE, "scheduledAt" TIMESTAMP WITH TIME ZONE, "searchVector" tsvector, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "PK_entries" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_entries_collection_locale_slug" ON "entries" ("collectionId", "locale", "slug")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_entries_collection_status" ON "entries" ("collectionId", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_entries_search" ON "entries" USING GIN ("searchVector")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_entries_collection_locale_slug" ON "entries" ("collectionId", "locale", "slug") WHERE "slug" IS NOT NULL AND "deletedAt" IS NULL`,
    );

    await queryRunner.query(
      `CREATE TABLE "entry_revisions" ("id" SERIAL NOT NULL, "entryId" integer NOT NULL, "version" integer NOT NULL, "data" jsonb NOT NULL, "publishedData" jsonb, "status" "public"."entries_status_enum" NOT NULL, "slug" character varying, "createdById" integer, "note" text NOT NULL DEFAULT '', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_entry_revisions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_entry_revisions_entry_version" ON "entry_revisions" ("entryId", "version")`,
    );

    await queryRunner.query(
      `CREATE TABLE "preview_tokens" ("id" SERIAL NOT NULL, "tokenHash" character varying NOT NULL, "entryId" integer NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdById" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_preview_tokens" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_preview_tokens_hash" ON "preview_tokens" ("tokenHash")`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."permissions_role_enum" AS ENUM('admin', 'editor', 'author')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."permissions_readscope_enum" AS ENUM('own', 'any')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."permissions_updatescope_enum" AS ENUM('own', 'any')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."permissions_deletescope_enum" AS ENUM('own', 'any')`,
    );
    await queryRunner.query(
      `CREATE TABLE "permissions" ("id" SERIAL NOT NULL, "role" "public"."permissions_role_enum" NOT NULL, "collectionSlug" character varying NOT NULL, "canCreate" boolean NOT NULL DEFAULT false, "canRead" boolean NOT NULL DEFAULT false, "canUpdate" boolean NOT NULL DEFAULT false, "canDelete" boolean NOT NULL DEFAULT false, "canPublish" boolean NOT NULL DEFAULT false, "readScope" "public"."permissions_readscope_enum" NOT NULL DEFAULT 'any', "updateScope" "public"."permissions_updatescope_enum" NOT NULL DEFAULT 'any', "deleteScope" "public"."permissions_deletescope_enum" NOT NULL DEFAULT 'any', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_permissions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_permissions_role_collection" ON "permissions" ("role", "collectionSlug")`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."api_tokens_role_enum" AS ENUM('admin', 'editor', 'author')`,
    );
    await queryRunner.query(
      `CREATE TABLE "api_tokens" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "prefix" character varying NOT NULL, "tokenHash" character varying NOT NULL, "role" "public"."api_tokens_role_enum" NOT NULL DEFAULT 'editor', "scopes" jsonb NOT NULL DEFAULT '["management"]', "createdById" integer, "expiresAt" TIMESTAMP WITH TIME ZONE, "lastUsedAt" TIMESTAMP WITH TIME ZONE, "revoked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_api_tokens" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_api_tokens_prefix" ON "api_tokens" ("prefix")`,
    );

    await queryRunner.query(
      `CREATE TABLE "webhooks" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "url" character varying NOT NULL, "events" jsonb NOT NULL DEFAULT '[]', "secret" character varying NOT NULL, "enabled" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_webhooks" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "webhook_deliveries" ("id" SERIAL NOT NULL, "webhookId" integer NOT NULL, "event" character varying NOT NULL, "statusCode" integer, "success" boolean NOT NULL DEFAULT false, "error" text NOT NULL DEFAULT '', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_webhook_deliveries" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TABLE "audit_logs" ("id" SERIAL NOT NULL, "actorId" integer, "actorEmail" character varying, "action" character varying NOT NULL, "resourceType" character varying NOT NULL, "resourceId" character varying, "metadata" jsonb NOT NULL DEFAULT '{}', "ip" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_actor" ON "audit_logs" ("actorId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_action" ON "audit_logs" ("action")`,
    );

    await queryRunner.query(
      `CREATE TABLE "settings" ("id" SERIAL NOT NULL, "key" character varying NOT NULL, "value" jsonb NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_settings_key" UNIQUE ("key"), CONSTRAINT "PK_settings" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TABLE "media_folders" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, "parentId" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_media_folders" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "alt" character varying NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "caption" character varying NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "checksum" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "width" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "height" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "folderId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP`,
    );

    await queryRunner.query(
      `ALTER TABLE "entries" ADD CONSTRAINT "FK_entries_collection" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "entries" ADD CONSTRAINT "FK_entries_author" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "entry_revisions" ADD CONSTRAINT "FK_revisions_entry" FOREIGN KEY ("entryId") REFERENCES "entries"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "entry_revisions" ADD CONSTRAINT "FK_revisions_user" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "preview_tokens" ADD CONSTRAINT "FK_preview_entry" FOREIGN KEY ("entryId") REFERENCES "entries"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "api_tokens" ADD CONSTRAINT "FK_api_tokens_user" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "webhook_deliveries" ADD CONSTRAINT "FK_webhook_deliveries_webhook" FOREIGN KEY ("webhookId") REFERENCES "webhooks"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "media_folders" ADD CONSTRAINT "FK_media_folders_parent" FOREIGN KEY ("parentId") REFERENCES "media_folders"("id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD CONSTRAINT "FK_media_folder" FOREIGN KEY ("folderId") REFERENCES "media_folders"("id") ON DELETE SET NULL`,
    );

    await this.migrateLegacyContent(queryRunner);
  }

  private async migrateLegacyContent(queryRunner: QueryRunner): Promise<void> {
    const collectionsExist = (await queryRunner.query(
      `SELECT to_regclass('public.collections') as name`,
    )) as Array<{ name: string | null }>;
    if (!collectionsExist?.[0]?.name) return;

    const contentTable = (await queryRunner.query(
      `SELECT to_regclass('public.content') as name`,
    )) as Array<{ name: string | null }>;
    if (!contentTable?.[0]?.name) return;

    await queryRunner.query(`
      INSERT INTO "collections" ("name", "slug", "description", "kind", "fields")
      VALUES
        ('Posts', 'posts', 'Articles and blog posts', 'collection',
          '[{"name":"title","type":"string","required":true,"localized":true},{"name":"slug","type":"uid","required":true},{"name":"excerpt","type":"text","localized":true},{"name":"body","type":"richtext","localized":true},{"name":"cover","type":"media"},{"name":"categories","type":"relationMany","relationCollection":"categories"},{"name":"tags","type":"relationMany","relationCollection":"tags"},{"name":"seoTitle","type":"string"},{"name":"seoDescription","type":"text"}]'::jsonb),
        ('Pages', 'pages', 'Static pages', 'collection',
          '[{"name":"title","type":"string","required":true,"localized":true},{"name":"slug","type":"uid","required":true},{"name":"body","type":"richtext","localized":true},{"name":"seoTitle","type":"string"},{"name":"seoDescription","type":"text"}]'::jsonb),
        ('Categories', 'categories', 'Post categories', 'collection',
          '[{"name":"name","type":"string","required":true},{"name":"slug","type":"uid","required":true}]'::jsonb),
        ('Tags', 'tags', 'Post tags', 'collection',
          '[{"name":"name","type":"string","required":true},{"name":"slug","type":"uid","required":true}]'::jsonb),
        ('Site settings', 'site-settings', 'Global site configuration', 'single',
          '[{"name":"siteName","type":"string","required":true},{"name":"tagline","type":"string"},{"name":"defaultSeoTitle","type":"string"},{"name":"defaultSeoDescription","type":"text"}]'::jsonb)
      ON CONFLICT ("slug") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "locales" ("code", "name", "isDefault")
      VALUES ('en', 'English', true)
      ON CONFLICT ("code") DO NOTHING
    `);

    const categoriesTable = (await queryRunner.query(
      `SELECT to_regclass('public.categories') as name`,
    )) as Array<{ name: string | null }>;
    if (categoriesTable?.[0]?.name) {
      await queryRunner.query(`
        INSERT INTO "entries" ("collectionId", "locale", "slug", "status", "data", "publishedData", "publishedAt")
        SELECT c.id, 'en', cat.slug, 'published',
               jsonb_build_object('name', cat.name, 'slug', cat.slug),
               jsonb_build_object('name', cat.name, 'slug', cat.slug),
               now()
        FROM "categories" cat
        CROSS JOIN "collections" c
        WHERE c.slug = 'categories'
          AND NOT EXISTS (
            SELECT 1 FROM "entries" e
            WHERE e."collectionId" = c.id AND e.slug = cat.slug AND e.locale = 'en'
          )
      `);
    }

    const tagsTable = (await queryRunner.query(
      `SELECT to_regclass('public.tags') as name`,
    )) as Array<{ name: string | null }>;
    if (tagsTable?.[0]?.name) {
      await queryRunner.query(`
        INSERT INTO "entries" ("collectionId", "locale", "slug", "status", "data", "publishedData", "publishedAt")
        SELECT c.id, 'en', t.slug, 'published',
               jsonb_build_object('name', t.name, 'slug', t.slug),
               jsonb_build_object('name', t.name, 'slug', t.slug),
               now()
        FROM "tags" t
        CROSS JOIN "collections" c
        WHERE c.slug = 'tags'
          AND NOT EXISTS (
            SELECT 1 FROM "entries" e
            WHERE e."collectionId" = c.id AND e.slug = t.slug AND e.locale = 'en'
          )
      `);
    }

    await queryRunner.query(`
      INSERT INTO "entries" ("collectionId", "locale", "slug", "status", "data", "publishedData", "authorId", "publishedAt", "createdAt", "updatedAt")
      SELECT
        col.id,
        'en',
        content.slug,
        CASE WHEN content.status = 'published' THEN 'published'::entries_status_enum ELSE 'draft'::entries_status_enum END,
        jsonb_build_object(
          'title', content.title,
          'slug', content.slug,
          'body', content.body,
          'categories', COALESCE((
            SELECT jsonb_agg(e.id)
            FROM content_categories cc
            JOIN categories cat ON cat.id = cc."categoryId"
            JOIN collections cc_col ON cc_col.slug = 'categories'
            JOIN entries e ON e."collectionId" = cc_col.id AND e.slug = cat.slug
            WHERE cc."contentId" = content.id
          ), '[]'::jsonb),
          'tags', COALESCE((
            SELECT jsonb_agg(e.id)
            FROM content_tags ct
            JOIN tags t ON t.id = ct."tagId"
            JOIN collections t_col ON t_col.slug = 'tags'
            JOIN entries e ON e."collectionId" = t_col.id AND e.slug = t.slug
            WHERE ct."contentId" = content.id
          ), '[]'::jsonb)
        ),
        CASE WHEN content.status = 'published' THEN jsonb_build_object(
          'title', content.title,
          'slug', content.slug,
          'body', content.body
        ) ELSE NULL END,
        content."authorId",
        content."publishedAt",
        content."createdAt",
        content."updatedAt"
      FROM content
      CROSS JOIN collections col
      WHERE col.slug = 'posts'
        AND NOT EXISTS (
          SELECT 1 FROM entries e
          WHERE e."collectionId" = col.id AND e.slug = content.slug AND e.locale = 'en'
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "media" DROP CONSTRAINT IF EXISTS "FK_media_folder"`,
    );
    await queryRunner.query(
      `ALTER TABLE "media_folders" DROP CONSTRAINT IF EXISTS "FK_media_folders_parent"`,
    );
    await queryRunner.query(
      `ALTER TABLE "webhook_deliveries" DROP CONSTRAINT IF EXISTS "FK_webhook_deliveries_webhook"`,
    );
    await queryRunner.query(
      `ALTER TABLE "api_tokens" DROP CONSTRAINT IF EXISTS "FK_api_tokens_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "preview_tokens" DROP CONSTRAINT IF EXISTS "FK_preview_entry"`,
    );
    await queryRunner.query(
      `ALTER TABLE "entry_revisions" DROP CONSTRAINT IF EXISTS "FK_revisions_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "entry_revisions" DROP CONSTRAINT IF EXISTS "FK_revisions_entry"`,
    );
    await queryRunner.query(
      `ALTER TABLE "entries" DROP CONSTRAINT IF EXISTS "FK_entries_author"`,
    );
    await queryRunner.query(
      `ALTER TABLE "entries" DROP CONSTRAINT IF EXISTS "FK_entries_collection"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "media_folders"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "settings"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "webhook_deliveries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "webhooks"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "api_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "preview_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "entry_revisions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "entries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "collections"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "locales"`);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."api_tokens_role_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."permissions_deletescope_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."permissions_updatescope_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."permissions_readscope_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."permissions_role_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."entries_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."collections_kind_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "isActive"`,
    );
  }
}
