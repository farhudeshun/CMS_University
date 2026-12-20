import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { Role } from './common/decorators/roles.decorator';
import dataSource from './data-source';
import { Collection, CollectionKind } from './collections/collection.entity';
import { FieldDefinition } from './collections/field.types';
import { Entry, EntryStatus } from './entries/entry.entity';
import { Locale } from './locales/locale.entity';
import { AccessScope, Permission } from './permissions/permission.entity';
import { Setting } from './settings/setting.entity';
import { User } from './users/user.entity';

const POST_FIELDS: FieldDefinition[] = [
  { name: 'title', type: 'string', required: true, localized: true },
  { name: 'slug', type: 'uid', required: true, unique: true },
  { name: 'excerpt', type: 'text', localized: true },
  { name: 'body', type: 'richtext', localized: true },
  { name: 'cover', type: 'media' },
  {
    name: 'categories',
    type: 'relationMany',
    relationCollection: 'categories',
  },
  { name: 'tags', type: 'relationMany', relationCollection: 'tags' },
  { name: 'seoTitle', type: 'string' },
  { name: 'seoDescription', type: 'text' },
];

async function seed() {
  const db = await dataSource.initialize();

  try {
    const userRepository = db.getRepository(User);
    const localeRepository = db.getRepository(Locale);
    const collectionRepository = db.getRepository(Collection);
    const entryRepository = db.getRepository(Entry);
    const permissionRepository = db.getRepository(Permission);
    const settingRepository = db.getRepository(Setting);

    const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin12345';

    let admin = await userRepository.findOne({ where: { email: adminEmail } });
    if (!admin) {
      admin = await userRepository.save(
        userRepository.create({
          email: adminEmail,
          name: 'Administrator',
          passwordHash: await bcrypt.hash(adminPassword, 10),
          role: Role.ADMIN,
          isActive: true,
        }),
      );
      console.log(`Created admin user: ${adminEmail}`);
    } else {
      console.log(`Admin user ${adminEmail} already exists — skipping.`);
    }

    if (!(await localeRepository.findOne({ where: { code: 'en' } }))) {
      await localeRepository.save(
        localeRepository.create({
          code: 'en',
          name: 'English',
          isDefault: true,
        }),
      );
    }

    const collections: Array<{
      name: string;
      slug: string;
      description: string;
      kind: CollectionKind;
      fields: FieldDefinition[];
    }> = [
      {
        name: 'Posts',
        slug: 'posts',
        description: 'Articles and blog posts',
        kind: CollectionKind.COLLECTION,
        fields: POST_FIELDS,
      },
      {
        name: 'Pages',
        slug: 'pages',
        description: 'Static pages',
        kind: CollectionKind.COLLECTION,
        fields: [
          { name: 'title', type: 'string', required: true, localized: true },
          { name: 'slug', type: 'uid', required: true, unique: true },
          { name: 'body', type: 'richtext', localized: true },
          { name: 'seoTitle', type: 'string' },
          { name: 'seoDescription', type: 'text' },
        ],
      },
      {
        name: 'Categories',
        slug: 'categories',
        description: 'Post categories',
        kind: CollectionKind.COLLECTION,
        fields: [
          { name: 'name', type: 'string', required: true },
          { name: 'slug', type: 'uid', required: true, unique: true },
        ],
      },
      {
        name: 'Tags',
        slug: 'tags',
        description: 'Post tags',
        kind: CollectionKind.COLLECTION,
        fields: [
          { name: 'name', type: 'string', required: true },
          { name: 'slug', type: 'uid', required: true, unique: true },
        ],
      },
      {
        name: 'Site settings',
        slug: 'site-settings',
        description: 'Global site configuration',
        kind: CollectionKind.SINGLE,
        fields: [
          { name: 'siteName', type: 'string', required: true },
          { name: 'tagline', type: 'string' },
          { name: 'defaultSeoTitle', type: 'string' },
          { name: 'defaultSeoDescription', type: 'text' },
        ],
      },
    ];

    for (const item of collections) {
      const existing = await collectionRepository.findOne({
        where: { slug: item.slug },
      });
      if (!existing) {
        await collectionRepository.save(collectionRepository.create(item));
        console.log(`Created collection: ${item.slug}`);
      }
    }

    const taxonomy = [
      { collection: 'categories', name: 'News', slug: 'news' },
      { collection: 'categories', name: 'Blog', slug: 'blog' },
      { collection: 'categories', name: 'Tutorials', slug: 'tutorials' },
      { collection: 'tags', name: 'Announcement', slug: 'announcement' },
      { collection: 'tags', name: 'Release', slug: 'release' },
      { collection: 'tags', name: 'Guide', slug: 'guide' },
    ];

    for (const item of taxonomy) {
      const collection = await collectionRepository.findOneOrFail({
        where: { slug: item.collection },
      });
      const existing = await entryRepository.findOne({
        where: { collectionId: collection.id, slug: item.slug, locale: 'en' },
      });
      if (!existing) {
        const data = { name: item.name, slug: item.slug };
        await entryRepository.save(
          entryRepository.create({
            collectionId: collection.id,
            locale: 'en',
            slug: item.slug,
            status: EntryStatus.PUBLISHED,
            data,
            publishedData: data,
            publishedAt: new Date(),
            authorId: admin.id,
          }),
        );
      }
    }

    const site = await collectionRepository.findOneOrFail({
      where: { slug: 'site-settings' },
    });
    if (
      !(await entryRepository.findOne({
        where: { collectionId: site.id, locale: 'en' },
      }))
    ) {
      const data = {
        siteName: 'CMS Service',
        tagline: 'Original headless content platform',
      };
      await entryRepository.save(
        entryRepository.create({
          collectionId: site.id,
          locale: 'en',
          slug: 'site-settings',
          status: EntryStatus.PUBLISHED,
          data,
          publishedData: data,
          publishedAt: new Date(),
          authorId: admin.id,
        }),
      );
    }

    const permissionRows: Array<
      Partial<Permission> & { role: Role; collectionSlug: string }
    > = [
      {
        role: Role.EDITOR,
        collectionSlug: '*',
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: true,
        canPublish: true,
        readScope: AccessScope.ANY,
        updateScope: AccessScope.ANY,
        deleteScope: AccessScope.ANY,
      },
      {
        role: Role.AUTHOR,
        collectionSlug: 'posts',
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: true,
        canPublish: true,
        readScope: AccessScope.OWN,
        updateScope: AccessScope.OWN,
        deleteScope: AccessScope.OWN,
      },
      {
        role: Role.AUTHOR,
        collectionSlug: 'pages',
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: true,
        canPublish: false,
        readScope: AccessScope.OWN,
        updateScope: AccessScope.OWN,
        deleteScope: AccessScope.OWN,
      },
      {
        role: Role.AUTHOR,
        collectionSlug: 'categories',
        canCreate: false,
        canRead: true,
        canUpdate: false,
        canDelete: false,
        canPublish: false,
        readScope: AccessScope.ANY,
        updateScope: AccessScope.OWN,
        deleteScope: AccessScope.OWN,
      },
      {
        role: Role.AUTHOR,
        collectionSlug: 'tags',
        canCreate: false,
        canRead: true,
        canUpdate: false,
        canDelete: false,
        canPublish: false,
        readScope: AccessScope.ANY,
        updateScope: AccessScope.OWN,
        deleteScope: AccessScope.OWN,
      },
    ];

    for (const row of permissionRows) {
      const existing = await permissionRepository.findOne({
        where: { role: row.role, collectionSlug: row.collectionSlug },
      });
      if (!existing) {
        await permissionRepository.save(permissionRepository.create(row));
      }
    }

    const posts = await collectionRepository.findOneOrFail({
      where: { slug: 'posts' },
    });
    if (
      !(await entryRepository.findOne({
        where: { collectionId: posts.id, locale: 'en' },
      }))
    ) {
      const data = {
        title: 'The desk is open',
        slug: 'the-desk-is-open',
        excerpt: 'Folio now has a public journal and an editorial desk.',
        body: 'This first story was seeded so the public site has something to read.\n\nSign in at /admin, write another post, and publish it.',
      };
      await entryRepository.save(
        entryRepository.create({
          collectionId: posts.id,
          locale: 'en',
          slug: data.slug,
          status: EntryStatus.PUBLISHED,
          data,
          publishedData: data,
          publishedAt: new Date(),
          authorId: admin.id,
        }),
      );
    }

    const pages = await collectionRepository.findOneOrFail({
      where: { slug: 'pages' },
    });
    if (
      !(await entryRepository.findOne({
        where: { collectionId: pages.id, slug: 'about', locale: 'en' },
      }))
    ) {
      const data = {
        title: 'About Folio',
        slug: 'about',
        body: 'Folio is an original headless CMS: typed collections, drafts, revisions, and a public delivery API.',
      };
      await entryRepository.save(
        entryRepository.create({
          collectionId: pages.id,
          locale: 'en',
          slug: 'about',
          status: EntryStatus.PUBLISHED,
          data,
          publishedData: data,
          publishedAt: new Date(),
          authorId: admin.id,
        }),
      );
    }

    const defaults: Record<string, unknown> = {
      siteName: 'CMS Service',
      allowPublicRegistration: false,
      defaultLocale: 'en',
    };
    for (const [key, value] of Object.entries(defaults)) {
      if (!(await settingRepository.findOne({ where: { key } }))) {
        await settingRepository.save(settingRepository.create({ key, value }));
      }
    }

    await db.query(
      `UPDATE entries SET "searchVector" = to_tsvector('simple', coalesce(slug, '') || ' ' || coalesce(data::text, ''))`,
    );

    console.log('Seed completed.');
  } finally {
    await db.destroy();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
