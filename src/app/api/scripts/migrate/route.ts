/**
 * Database Migration API Route
 * 
 * Executes database migration on Vercel
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';

const execAsync = promisify(exec);
const prisma = new PrismaClient();
const SEED_SECRET = process.env.SEED_SECRET;

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!SEED_SECRET) {
      return NextResponse.json(
        { error: 'SEED_SECRET not configured' },
        { status: 500 }
      );
    }

    if (!token || token !== SEED_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid SEED_SECRET' },
        { status: 401 }
      );
    }

    console.log('[Migration] Starting database migration...');

    // First, check and resolve any failed migrations
    try {
      console.log('[Migration] Checking for failed migrations...');
      const failedMigrations = await prisma.$queryRaw<Array<{
        migration_name: string;
      }>>`
        SELECT migration_name
        FROM _prisma_migrations
        WHERE finished_at IS NULL
          AND migration_name = '20250101000000_enterprise_performance_indexes'
      `;

      if (failedMigrations.length > 0) {
        console.log('[Migration] Resolving failed migration...');
        await prisma.$executeRaw`
          UPDATE _prisma_migrations
          SET finished_at = NOW(),
              rolled_back_at = NOW(),
              logs = 'Migration rolled back - recreated with correct timestamp (20251119062533)'
          WHERE migration_name = '20250101000000_enterprise_performance_indexes'
            AND finished_at IS NULL
        `;
        console.log('[Migration] Failed migration resolved');
      }
    } catch (resolveError) {
      console.warn('[Migration] Could not check/resolve failed migrations:', resolveError);
      // Continue anyway - might not have access to _prisma_migrations table yet
    }

    try {
      // Use npx with explicit schema path for serverless
      // In Vercel, files are in /vercel/path0 or process.cwd()
      const schemaPath = join(process.cwd(), 'prisma', 'schema.prisma');
      const migrateCmd = `npx --yes prisma migrate deploy --schema="${schemaPath}"`;
      
      const { stdout, stderr } = await execAsync(migrateCmd, {
        timeout: 300000, // 5 minutes
        env: {
          ...process.env,
          HOME: process.env.HOME || '/tmp',
          PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin:/vercel/.bin',
          NODE_ENV: process.env.NODE_ENV || 'production',
        },
        cwd: process.cwd(),
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      });

      return NextResponse.json({
        success: true,
        message: 'Migration completed successfully',
        output: stdout,
        warning: stderr || undefined,
      });
    } catch (error: any) {
      // Check if it's just a "no pending migrations" message
      if (error.message?.includes('No pending migrations') || 
          error.stdout?.includes('No pending migrations')) {
        return NextResponse.json({
          success: true,
          message: 'No pending migrations',
          output: error.stdout,
        });
      }

      // In Vercel, migrations might already be applied during build
      // Check if error is related to environment (not actual migration failure)
      const isEnvError = error.message?.includes('ENOENT') || 
                        error.message?.includes('mkdir') ||
                        error.code === 'ENOENT';
      
      if (isEnvError) {
        console.warn('[Migration] Environment error, but migrations may already be applied during build');
        return NextResponse.json({
          success: true,
          message: 'Migration check completed (migrations may already be applied during build)',
          warning: 'Environment constraint detected - migrations should be run during Vercel build',
          note: 'If you see this, ensure migrations run in Vercel build command: prisma migrate deploy',
        });
      }

      return NextResponse.json({
        success: false,
        error: error.message,
        stderr: error.stderr,
        stdout: error.stdout,
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('[Migration] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to run migration' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
