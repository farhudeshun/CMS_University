"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const bcrypt = __importStar(require("bcryptjs"));
const roles_decorator_1 = require("./common/decorators/roles.decorator");
const data_source_1 = __importDefault(require("./data-source"));
const collection_entity_1 = require("./collections/collection.entity");
const entry_entity_1 = require("./entries/entry.entity");
const locale_entity_1 = require("./locales/locale.entity");
const permission_entity_1 = require("./permissions/permission.entity");
const setting_entity_1 = require("./settings/setting.entity");
const user_entity_1 = require("./users/user.entity");
const POST_FIELDS = [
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
    const db = await data_source_1.default.initialize();
    try {
        const userRepository = db.getRepository(user_entity_1.User);
        const localeRepository = db.getRepository(locale_entity_1.Locale);
        const collectionRepository = db.getRepository(collection_entity_1.Collection);
        const entryRepository = db.getRepository(entry_entity_1.Entry);
        const permissionRepository = db.getRepository(permission_entity_1.Permission);
        const settingRepository = db.getRepository(setting_entity_1.Setting);
        const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
        const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin12345';
        let admin = await userRepository.findOne({ where: { email: adminEmail } });
        if (!admin) {
            admin = await userRepository.save(userRepository.create({
                email: adminEmail,
                name: 'Administrator',
                passwordHash: await bcrypt.hash(adminPassword, 10),
                role: roles_decorator_1.Role.ADMIN,
                isActive: true,
            }));
            console.log(`Created admin user: ${adminEmail}`);
        }
        else {
            console.log(`Admin user ${adminEmail} already exists — skipping.`);
        }
        if (!(await localeRepository.findOne({ where: { code: 'en' } }))) {
            await localeRepository.save(localeRepository.create({
                code: 'en',
                name: 'English',
                isDefault: true,
            }));
        }
        const collections = [
            {
                name: 'Posts',
                slug: 'posts',
                description: 'Articles and blog posts',
                kind: collection_entity_1.CollectionKind.COLLECTION,
                fields: POST_FIELDS,
            },
            {
                name: 'Pages',
                slug: 'pages',
                description: 'Static pages',
                kind: collection_entity_1.CollectionKind.COLLECTION,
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
                kind: collection_entity_1.CollectionKind.COLLECTION,
                fields: [
                    { name: 'name', type: 'string', required: true },
                    { name: 'slug', type: 'uid', required: true, unique: true },
                ],
            },
            {
                name: 'Tags',
                slug: 'tags',
                description: 'Post tags',
                kind: collection_entity_1.CollectionKind.COLLECTION,
                fields: [
                    { name: 'name', type: 'string', required: true },
                    { name: 'slug', type: 'uid', required: true, unique: true },
                ],
            },
            {
                name: 'Site settings',
                slug: 'site-settings',
                description: 'Global site configuration',
                kind: collection_entity_1.CollectionKind.SINGLE,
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
                await entryRepository.save(entryRepository.create({
                    collectionId: collection.id,
                    locale: 'en',
                    slug: item.slug,
                    status: entry_entity_1.EntryStatus.PUBLISHED,
                    data,
                    publishedData: data,
                    publishedAt: new Date(),
                    authorId: admin.id,
                }));
            }
        }
        const site = await collectionRepository.findOneOrFail({
            where: { slug: 'site-settings' },
        });
        if (!(await entryRepository.findOne({
            where: { collectionId: site.id, locale: 'en' },
        }))) {
            const data = {
                siteName: 'CMS Service',
                tagline: 'Original headless content platform',
            };
            await entryRepository.save(entryRepository.create({
                collectionId: site.id,
                locale: 'en',
                slug: 'site-settings',
                status: entry_entity_1.EntryStatus.PUBLISHED,
                data,
                publishedData: data,
                publishedAt: new Date(),
                authorId: admin.id,
            }));
        }
        const permissionRows = [
            {
                role: roles_decorator_1.Role.EDITOR,
                collectionSlug: '*',
                canCreate: true,
                canRead: true,
                canUpdate: true,
                canDelete: true,
                canPublish: true,
                readScope: permission_entity_1.AccessScope.ANY,
                updateScope: permission_entity_1.AccessScope.ANY,
                deleteScope: permission_entity_1.AccessScope.ANY,
            },
            {
                role: roles_decorator_1.Role.AUTHOR,
                collectionSlug: 'posts',
                canCreate: true,
                canRead: true,
                canUpdate: true,
                canDelete: true,
                canPublish: true,
                readScope: permission_entity_1.AccessScope.OWN,
                updateScope: permission_entity_1.AccessScope.OWN,
                deleteScope: permission_entity_1.AccessScope.OWN,
            },
            {
                role: roles_decorator_1.Role.AUTHOR,
                collectionSlug: 'pages',
                canCreate: true,
                canRead: true,
                canUpdate: true,
                canDelete: true,
                canPublish: false,
                readScope: permission_entity_1.AccessScope.OWN,
                updateScope: permission_entity_1.AccessScope.OWN,
                deleteScope: permission_entity_1.AccessScope.OWN,
            },
            {
                role: roles_decorator_1.Role.AUTHOR,
                collectionSlug: 'categories',
                canCreate: false,
                canRead: true,
                canUpdate: false,
                canDelete: false,
                canPublish: false,
                readScope: permission_entity_1.AccessScope.ANY,
                updateScope: permission_entity_1.AccessScope.OWN,
                deleteScope: permission_entity_1.AccessScope.OWN,
            },
            {
                role: roles_decorator_1.Role.AUTHOR,
                collectionSlug: 'tags',
                canCreate: false,
                canRead: true,
                canUpdate: false,
                canDelete: false,
                canPublish: false,
                readScope: permission_entity_1.AccessScope.ANY,
                updateScope: permission_entity_1.AccessScope.OWN,
                deleteScope: permission_entity_1.AccessScope.OWN,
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
        if (!(await entryRepository.findOne({
            where: { collectionId: posts.id, locale: 'en' },
        }))) {
            const data = {
                title: 'The desk is open',
                slug: 'the-desk-is-open',
                excerpt: 'Folio now has a public journal and an editorial desk.',
                body: 'This first story was seeded so the public site has something to read.\n\nSign in at /admin, write another post, and publish it.',
            };
            await entryRepository.save(entryRepository.create({
                collectionId: posts.id,
                locale: 'en',
                slug: data.slug,
                status: entry_entity_1.EntryStatus.PUBLISHED,
                data,
                publishedData: data,
                publishedAt: new Date(),
                authorId: admin.id,
            }));
        }
        const pages = await collectionRepository.findOneOrFail({
            where: { slug: 'pages' },
        });
        if (!(await entryRepository.findOne({
            where: { collectionId: pages.id, slug: 'about', locale: 'en' },
        }))) {
            const data = {
                title: 'About Folio',
                slug: 'about',
                body: 'Folio is an original headless CMS: typed collections, drafts, revisions, and a public delivery API.',
            };
            await entryRepository.save(entryRepository.create({
                collectionId: pages.id,
                locale: 'en',
                slug: 'about',
                status: entry_entity_1.EntryStatus.PUBLISHED,
                data,
                publishedData: data,
                publishedAt: new Date(),
                authorId: admin.id,
            }));
        }
        const defaults = {
            siteName: 'CMS Service',
            allowPublicRegistration: false,
            defaultLocale: 'en',
        };
        for (const [key, value] of Object.entries(defaults)) {
            if (!(await settingRepository.findOne({ where: { key } }))) {
                await settingRepository.save(settingRepository.create({ key, value }));
            }
        }
        await db.query(`UPDATE entries SET "searchVector" = to_tsvector('simple', coalesce(slug, '') || ' ' || coalesce(data::text, ''))`);
        console.log('Seed completed.');
    }
    finally {
        await db.destroy();
    }
}
seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
//# sourceMappingURL=seed.js.map