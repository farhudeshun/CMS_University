import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1791796716585 implements MigrationInterface {
  name = 'Init1791796716585';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" SERIAL NOT NULL, "tokenHash" character varying NOT NULL, "userId" integer NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c25bc63d248ca90e8dcc1d92d0" ON "refresh_tokens" ("tokenHash") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'editor', 'author')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "email" character varying NOT NULL, "name" character varying, "passwordHash" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'author', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "media" ("id" SERIAL NOT NULL, "filename" character varying NOT NULL, "originalName" character varying NOT NULL, "mimetype" character varying NOT NULL, "size" integer NOT NULL, "url" character varying NOT NULL, "uploadedById" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_420d9f679d41281f282f5bc7d09" UNIQUE ("slug"), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."content_status_enum" AS ENUM('draft', 'published')`,
    );
    await queryRunner.query(
      `CREATE TABLE "content" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "slug" character varying NOT NULL, "body" text NOT NULL DEFAULT '', "status" "public"."content_status_enum" NOT NULL DEFAULT 'draft', "publishedAt" TIMESTAMP WITH TIME ZONE, "authorId" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_dfe3ab560d448427f463febbe77" UNIQUE ("slug"), CONSTRAINT "PK_6a2083913f3647b44f205204e36" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_b3aa10c29ea4e61a830362bd25a" UNIQUE ("slug"), CONSTRAINT "PK_e7dc17249a1148a1970748eda99" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "content_categories" ("contentId" integer NOT NULL, "categoryId" integer NOT NULL, CONSTRAINT "PK_ce3c09f27e098711a546823fe3f" PRIMARY KEY ("contentId", "categoryId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_607d740ea789b9d45d745e7457" ON "content_categories" ("contentId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a992b724a3128c80cec4bd1495" ON "content_categories" ("categoryId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "content_tags" ("contentId" integer NOT NULL, "tagId" integer NOT NULL, CONSTRAINT "PK_f1c9b9d5fc7faac84b1ed0044c5" PRIMARY KEY ("contentId", "tagId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9d3853e9719ec8b82563d5cc2c" ON "content_tags" ("contentId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_141a13263ed357e11cc52235a0" ON "content_tags" ("tagId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_610102b60fea1455310ccd299de" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD CONSTRAINT "FK_4974d31d47717ebefc8b613eb27" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "content" ADD CONSTRAINT "FK_93951308013e484eb6ab7888a1b" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_categories" ADD CONSTRAINT "FK_607d740ea789b9d45d745e74570" FOREIGN KEY ("contentId") REFERENCES "content"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_categories" ADD CONSTRAINT "FK_a992b724a3128c80cec4bd1495b" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_tags" ADD CONSTRAINT "FK_9d3853e9719ec8b82563d5cc2ca" FOREIGN KEY ("contentId") REFERENCES "content"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_tags" ADD CONSTRAINT "FK_141a13263ed357e11cc52235a03" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "content_tags" DROP CONSTRAINT "FK_141a13263ed357e11cc52235a03"`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_tags" DROP CONSTRAINT "FK_9d3853e9719ec8b82563d5cc2ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_categories" DROP CONSTRAINT "FK_a992b724a3128c80cec4bd1495b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "content_categories" DROP CONSTRAINT "FK_607d740ea789b9d45d745e74570"`,
    );
    await queryRunner.query(
      `ALTER TABLE "content" DROP CONSTRAINT "FK_93951308013e484eb6ab7888a1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" DROP CONSTRAINT "FK_4974d31d47717ebefc8b613eb27"`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_610102b60fea1455310ccd299de"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_141a13263ed357e11cc52235a0"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9d3853e9719ec8b82563d5cc2c"`,
    );
    await queryRunner.query(`DROP TABLE "content_tags"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a992b724a3128c80cec4bd1495"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_607d740ea789b9d45d745e7457"`,
    );
    await queryRunner.query(`DROP TABLE "content_categories"`);
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(`DROP TABLE "content"`);
    await queryRunner.query(`DROP TYPE "public"."content_status_enum"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "media"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c25bc63d248ca90e8dcc1d92d0"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
  }
}
