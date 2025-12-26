/**
 * Seed Categories API Route
 * 
 * Seeds categories and related data on Vercel
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const SEED_SECRET = process.env.SEED_SECRET;

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes max (Vercel hobby plan limit)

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

    console.log('[Seed] Seeding categories, attributes, and hero slides...');

    try {
      // This seed includes:
      // - Product types
      // - Categories (hierarchical)
      // - Attribute definitions
      // - Attribute values
      // - Category-attribute mappings
      // - Hero slides
      const { stdout, stderr } = await execAsync('tsx prisma/seed-clothing-production.ts', {
        timeout: 280000, // ~4.5 minutes (leave buffer for Vercel timeout)
      });

      return NextResponse.json({
        success: true,
        message: 'Categories seeded successfully',
        output: stdout,
        warning: stderr || undefined,
      });
    } catch (error: any) {
      // Check if data already exists
      if (error.message?.includes('already exists') || 
          error.stdout?.includes('already exists')) {
        return NextResponse.json({
          success: true,
          message: 'Categories may already exist',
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
      { error: error.message || 'Failed to seed categories' },
      { status: 500 }
    );
  }
}
