import dataSource from './data-source';

async function run() {
  const db = await dataSource.initialize();
  try {
    const applied = await db.runMigrations();
    console.log(
      applied.length
        ? `Applied migrations: ${applied.map((m) => m.name).join(', ')}`
        : 'No pending migrations.',
    );
  } finally {
    await db.destroy();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
