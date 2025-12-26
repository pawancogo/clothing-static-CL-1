/**
 * Complete Seed API Route
 * 
 * Seeds all necessary data for the project:
 * - Superadmin user
 * - Categories and attributes
 * - Hero slides
 * - All basic setup data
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

    console.log('[Seed All] Starting complete seed process...');

    const results: Record<string, any> = {
      roles: null,
      superadmin: null,
      categories: null,
      errors: [] as string[],
    };

    // Step 1: Seed Roles
    try {
      console.log('[Seed All] Step 1/3: Seeding roles...');
      const { stdout, stderr } = await execAsync('tsx prisma/seed-roles.ts', {
        timeout: 60000, // 1 minute
      });

      results.roles = {
        success: true,
        output: stdout,
        warning: stderr || undefined,
      };
    } catch (error: any) {
      if (error.message?.includes('already exists') || 
          error.stdout?.includes('already exists')) {
        results.roles = {
          success: true,
          message: 'Roles may already exist',
          output: error.stdout,
        };
      } else {
        results.roles = {
          success: false,
          error: error.message,
          stderr: error.stderr,
          stdout: error.stdout,
        };
        results.errors.push(`Roles: ${error.message}`);
      }
    }

    // Step 2: Seed Superadmin
    try {
      console.log('[Seed All] Step 1/2: Seeding superadmin...');
      const { stdout, stderr } = await execAsync('tsx prisma/seed-superadmin.ts', {
        timeout: 120000, // 2 minutes
      });

      results.superadmin = {
        success: true,
        output: stdout,
        warning: stderr || undefined,
      };
    } catch (error: any) {
      if (error.message?.includes('already exists') || 
          error.stdout?.includes('already exists')) {
        results.superadmin = {
          success: true,
          message: 'Superadmin already exists',
          output: error.stdout,
        };
      } else {
        results.superadmin = {
          success: false,
          error: error.message,
          stderr: error.stderr,
          stdout: error.stdout,
        };
        results.errors.push(`Superadmin: ${error.message}`);
      }
    }

    // Step 3: Seed Categories (includes hero slides)
    try {
      console.log('[Seed All] Step 3/3: Seeding categories and hero slides...');
      const { stdout, stderr } = await execAsync('tsx prisma/seed-clothing-production.ts', {
        timeout: 280000, // ~4.5 minutes (leave buffer for Vercel timeout)
      });

      results.categories = {
        success: true,
        output: stdout,
        warning: stderr || undefined,
      };
    } catch (error: any) {
      if (error.message?.includes('already exists') || 
          error.stdout?.includes('already exists')) {
        results.categories = {
          success: true,
          message: 'Categories may already exist',
          output: error.stdout,
        };
      } else {
        results.categories = {
          success: false,
          error: error.message,
          stderr: error.stderr,
          stdout: error.stdout,
        };
        results.errors.push(`Categories: ${error.message}`);
      }
    }

    const allSuccess = results.roles?.success && results.superadmin?.success && results.categories?.success;
    const hasErrors = results.errors.length > 0;

    return NextResponse.json({
      success: allSuccess && !hasErrors,
      message: allSuccess 
        ? 'Complete seed process finished successfully' 
        : 'Seed process completed with some warnings',
      results: {
        roles: results.roles,
        superadmin: results.superadmin,
        categories: results.categories,
        errors: hasErrors ? results.errors : undefined,
      },
      summary: {
        rolesSeeded: results.roles?.success || false,
        superadminSeeded: results.superadmin?.success || false,
        categoriesSeeded: results.categories?.success || false,
        heroSlidesSeeded: results.categories?.success || false, // Included in categories seed
      },
    }, { 
      status: allSuccess ? 200 : (hasErrors ? 500 : 200) 
    });
  } catch (error: any) {
    console.error('[Seed All] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to run complete seed process' },
      { status: 500 }
    );
  }
}

