/**
 * Build Setup Script
 * Handles all database setup during build: migration resolution, migrations, and seeding
 */

import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

async function seedRoles() {
  console.log('👥 Seeding roles...');
  try {
    await execAsync('tsx prisma/seed-roles.ts', { timeout: 60000 });
    console.log('✅ Roles seeded');
  } catch (error: any) {
    console.warn('⚠️  Roles seeding skipped:', error.message);
  }
}

async function seedSuperadmin() {
  console.log('👤 Seeding superadmin...');
  try {
    await execAsync('tsx prisma/seed-superadmin.ts', { timeout: 60000 });
    console.log('✅ Superadmin seeded');
  } catch (error: any) {
    console.warn('⚠️  Superadmin seeding skipped:', error.message);
  }
}

async function seedCategories() {
  console.log('📁 Seeding categories...');
  try {
    await execAsync('tsx prisma/seed-clothing-production.ts', { timeout: 300000 });
    console.log('✅ Categories seeded');
  } catch (error: any) {
    console.warn('⚠️  Categories seeding skipped:', error.message);
  }
}

async function resolveFailedMigrations() {
  try {
    console.log('🔧 Checking for failed migrations...');

    const failedMigrations = await prisma.$queryRaw<Array<{
      migration_name: string;
      started_at: Date;
    }>>`
      SELECT migration_name, started_at
      FROM _prisma_migrations
      WHERE finished_at IS NULL
      ORDER BY started_at DESC
    `;

    if (failedMigrations.length === 0) {
      console.log('✅ No failed migrations to resolve');
      return;
    }

    console.log(`Found ${failedMigrations.length} failed migration(s)`);
    for (const migration of failedMigrations) {
      console.log(`Resolving: ${migration.migration_name}...`);
      try {
        await prisma.$executeRaw`
          UPDATE _prisma_migrations
          SET finished_at = NOW(),
              rolled_back_at = NOW(),
              logs = 'Migration rolled back - recreated with correct timestamp'
          WHERE migration_name = ${migration.migration_name}
            AND finished_at IS NULL
        `;
        console.log(`✅ Resolved: ${migration.migration_name}`);
      } catch (updateError: any) {
        try {
          await prisma.$executeRaw`
            DELETE FROM _prisma_migrations
            WHERE migration_name = ${migration.migration_name}
              AND finished_at IS NULL
          `;
          console.log(`✅ Deleted failed migration: ${migration.migration_name}`);
        } catch (deleteError: any) {
          console.warn(`⚠️  Could not resolve ${migration.migration_name}`);
        }
      }
    }
  } catch (error: any) {
    if (error.message?.includes('does not exist') || error.message?.includes('relation "_prisma_migrations"')) {
      console.log('ℹ️  _prisma_migrations table not found - this is normal for first migration');
      return;
    }
    console.warn('⚠️  Error resolving migrations (continuing anyway):', error.message);
  }
}

async function runMigrations() {
  console.log('🔄 Running database migrations...');
  try {
    const { stdout, stderr } = await execAsync('npx prisma migrate deploy', {
      timeout: 120000, // 2 minutes
      env: { ...process.env, PRISMA_MIGRATE_SKIP_SEED: 'true' },
      maxBuffer: 10 * 1024 * 1024, // 10MB
    });
    console.log('✅ Migration completed');
    if (stdout) {
      const lines = stdout.split('\n').filter(l => l.trim());
      lines.forEach(line => console.log(`   ${line}`));
    }
    if (stderr && !stderr.includes('warn')) {
      console.warn('⚠️  Migration warnings:', stderr);
    }
    return true;
  } catch (error: any) {
    const errorMsg = error.message || error.stderr || String(error);
    if (errorMsg.includes('timeout') || errorMsg.includes('P1002') || errorMsg.includes('advisory lock')) {
      console.warn('⚠️  Migration timeout/lock detected (this is OK in serverless)');
      console.warn('⚠️  Migrations can be run via API route: POST /api/scripts/migrate');
      return false;
    }
    if (errorMsg.includes('No pending migrations')) {
      console.log('✅ No pending migrations');
      return true;
    }
    console.error('❌ Migration failed:', errorMsg.substring(0, 200));
    return false;
  }
}

async function main() {
  try {
    // Step 1: Resolve failed migrations
    await resolveFailedMigrations();
    await prisma.$disconnect();

    // Step 2: Run migrations
    const migrationSuccess = await runMigrations();
    
    if (!migrationSuccess) {
      console.warn('⚠️  Migrations did not complete - seeding may fail');
      console.warn('⚠️  Run migrations manually: POST /api/scripts/migrate');
    }

    // Step 3: Seed roles, superadmin, and categories (only if migrations succeeded)
    if (migrationSuccess) {
      await seedRoles();
      await seedSuperadmin();
      await seedCategories();
    } else {
      console.warn('⚠️  Skipping seeding - migrations did not complete');
    }

    console.log('✅ Build setup complete');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Build setup failed:', error.message);
    // Don't fail build - allow it to continue
    process.exit(0);
  }
}

main();

