/**
 * Reindex All Products API Route
 * 
 * Reindexes all products in the search index
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import SearchIndexerWorker from '@/services/search-indexer/worker';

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

    console.log('[Reindex] Starting full reindex...');

    // Get all active, approved products
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        status: 'APPROVED',
      },
      select: { id: true },
    });

    console.log(`[Reindex] Found ${products.length} products to reindex`);

    const worker = new SearchIndexerWorker();
    const results = {
      total: products.length,
      indexed: 0,
      failed: 0,
      errors: [] as string[],
    };

    // Process in batches
    const batchSize = 50; // Smaller batches for API route
    for (let i = 0; i < products.length; i += batchSize) {
      const batch = products.slice(i, i + batchSize);
      
      await Promise.allSettled(
        batch.map(async (product) => {
          try {
            await worker.indexProduct(product.id);
            results.indexed++;
          } catch (error: any) {
            results.failed++;
            results.errors.push(`Product ${product.id}: ${error.message}`);
          }
        })
      );

      console.log(`[Reindex] Progress: ${Math.min(i + batchSize, products.length)}/${products.length}`);
    }

    await prisma.$disconnect();

    return NextResponse.json({
      success: true,
      message: 'Reindex completed',
      results: {
        total: results.total,
        indexed: results.indexed,
        failed: results.failed,
        errors: results.errors.length > 0 ? results.errors.slice(0, 10) : undefined, // Limit errors in response
      },
    });
  } catch (error: any) {
    console.error('[Reindex] Error:', error);
    await prisma.$disconnect();
    return NextResponse.json(
      { error: error.message || 'Failed to reindex products' },
      { status: 500 }
    );
  }
}

