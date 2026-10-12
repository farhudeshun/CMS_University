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
const category_entity_1 = require("./content/category.entity");
const tag_entity_1 = require("./content/tag.entity");
const user_entity_1 = require("./users/user.entity");
async function seed() {
    const db = await data_source_1.default.initialize();
    try {
        const userRepository = db.getRepository(user_entity_1.User);
        const categoryRepository = db.getRepository(category_entity_1.Category);
        const tagRepository = db.getRepository(tag_entity_1.Tag);
        const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
        const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin12345';
        const existingAdmin = await userRepository.findOne({
            where: { email: adminEmail },
        });
        if (existingAdmin) {
            console.log(`Admin user ${adminEmail} already exists — skipping.`);
        }
        else {
            const passwordHash = await bcrypt.hash(adminPassword, 10);
            await userRepository.save(userRepository.create({
                email: adminEmail,
                name: 'Administrator',
                passwordHash,
                role: roles_decorator_1.Role.ADMIN,
            }));
            console.log(`Created admin user: ${adminEmail}`);
        }
        const starterCategories = [
            { name: 'News', slug: 'news' },
            { name: 'Blog', slug: 'blog' },
            { name: 'Tutorials', slug: 'tutorials' },
        ];
        for (const cat of starterCategories) {
            const existing = await categoryRepository.findOne({
                where: { slug: cat.slug },
            });
            if (!existing) {
                await categoryRepository.save(categoryRepository.create(cat));
                console.log(`Created category: ${cat.slug}`);
            }
        }
        const starterTags = [
            { name: 'Announcement', slug: 'announcement' },
            { name: 'Release', slug: 'release' },
            { name: 'Guide', slug: 'guide' },
        ];
        for (const tag of starterTags) {
            const existing = await tagRepository.findOne({
                where: { slug: tag.slug },
            });
            if (!existing) {
                await tagRepository.save(tagRepository.create(tag));
                console.log(`Created tag: ${tag.slug}`);
            }
        }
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