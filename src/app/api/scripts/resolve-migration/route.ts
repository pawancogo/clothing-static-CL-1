/**
 * Resolve Failed Migration API Route
 * 
 * Marks failed migrations as rolled back so new migrations can be applied
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const SEED_SECRET = process.env.SEED_SECRET;

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // 1 minute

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

    console.log('[Resolve Migration] Checking for failed migrations...');

    // Check for failed migrations
    const failedMigrations = await prisma.$queryRaw<Array<{
      migration_name: string;
      started_at: Date;
      finished_at: Date | null;
    }>>`
      SELECT migration_name, started_at, finished_at
      FROM _prisma_migrations
      WHERE finished_at IS NULL
      ORDER BY started_at DESC
    `;

    if (failedMigrations.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No failed migrations found',
        failedMigrations: [],
      });
    }

    console.log(`Found ${failedMigrations.length} failed migration(s)`);

    const resolved: string[] = [];

    // Mark failed migrations as rolled back
    for (const migration of failedMigrations) {
      // Only resolve the old incorrectly ordered migration
      if (migration.migration_name === '20250101000000_enterprise_performance_indexes') {
        console.log(`Marking ${migration.migration_name} as rolled back...`);
        
        await prisma.$executeRaw`
          UPDATE _prisma_migrations
          SET finished_at = NOW(),
              rolled_back_at = NOW(),
              logs = 'Migration rolled back - recreated with correct timestamp (20251119062533)'
          WHERE migration_name = ${migration.migration_name}
            AND finished_at IS NULL
        `;

        resolved.push(migration.migration_name);
      }
    }

    await prisma.$disconnect();

    return NextResponse.json({
      success: true,
      message: resolved.length > 0 
        ? `Resolved ${resolved.length} failed migration(s)`
        : 'No migrations needed resolution',
      resolved,
      failedMigrations: failedMigrations.map(m => m.migration_name),
    });
  } catch (error: any) {
    console.error('[Resolve Migration] Error:', error);
    await prisma.$disconnect();
    return NextResponse.json(
      { error: error.message || 'Failed to resolve migrations' },
      { status: 500 }
    );
  }
}

