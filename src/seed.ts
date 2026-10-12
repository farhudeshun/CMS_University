import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { Role } from './common/decorators/roles.decorator';
import dataSource from './data-source';
import { Category } from './content/category.entity';
import { Tag } from './content/tag.entity';
import { User } from './users/user.entity';

/**
 * Idempotent seed: safe to run multiple times. Creates the initial admin
 * account and some starter taxonomy.
 */
async function seed() {
  const db = await dataSource.initialize();

  try {
    const userRepository = db.getRepository(User);
    const categoryRepository = db.getRepository(Category);
    const tagRepository = db.getRepository(Tag);

    const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin12345';

    const existingAdmin = await userRepository.findOne({
      where: { email: adminEmail },
    });
    if (existingAdmin) {
      console.log(`Admin user ${adminEmail} already exists — skipping.`);
    } else {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await userRepository.save(
        userRepository.create({
          email: adminEmail,
          name: 'Administrator',
          passwordHash,
          role: Role.ADMIN,
        }),
      );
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
  } finally {
    await db.destroy();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
