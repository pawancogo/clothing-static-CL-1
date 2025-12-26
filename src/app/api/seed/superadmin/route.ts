/**
 * Seed Superadmin API Route
 * 
 * Creates the superadmin user on Vercel
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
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

    console.log('[Seed] Seeding superadmin...');

    try {
      const { stdout, stderr } = await execAsync('tsx prisma/seed-superadmin.ts', {
        timeout: 60000, // 1 minute
      });

      return NextResponse.json({
        success: true,
        message: 'Superadmin seeded successfully',
        output: stdout,
        warning: stderr || undefined,
        credentials: {
          email: 'pawancogoport@gmail.com',
          password: 'PawanSuperAdmin#2025',
        },
      });
    } catch (error: any) {
      // Check if user already exists
      if (error.message?.includes('already exists') || 
          error.stdout?.includes('already exists')) {
        return NextResponse.json({
          success: true,
          message: 'Superadmin already exists',
          output: error.stdout,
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
    console.error('[Seed] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to seed superadmin' },
      { status: 500 }
    );
  }
}
