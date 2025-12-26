/**
 * GET /api/collections
 * 
 * Returns all top-level collections (categories) for filter dropdowns
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const revalidate = 60;

export async function GET(request: NextRequest) {
  try {
    // Get clothing product type
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      return NextResponse.json({ data: [] });
    }

    // Fetch top-level categories
    const categories = await prisma.category.findMany({
      where: {
        productTypeId: clothingProductType.id,
        parentId: null, // Top-level categories only
        isActive: true,
        deletedAt: null,
      },
      select: {
        slug: true,
        name: true,
        description: true,
      },
      orderBy: { order: 'asc' },
    });

    const collections = categories.map(cat => ({
      slug: cat.slug,
      title: cat.name,
      description: cat.description || undefined,
      featured: false,
      image: '',
    }));

    return NextResponse.json(
      { data: collections },
      { headers: { 'Cache-Control': 'public, s-maxage=60' } }
    );
  } catch (error: any) {
    console.error('Collections API error:', error);
    return NextResponse.json(
      { error: 'Failed to load collections', details: error?.message },
      { status: 500 }
    );
  }
}

