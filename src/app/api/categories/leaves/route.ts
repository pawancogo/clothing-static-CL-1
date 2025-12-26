/**
 * GET /api/categories/leaves
 * 
 * Returns all leaf categories (categories with no children) for a given parent category
 * Query params:
 * - parentSlug: The slug of the parent category (optional, if not provided returns all top-level categories)
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const parentSlug = searchParams.get('parentSlug');

    // Get clothing product type
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      return NextResponse.json({ data: [] });
    }

    let whereClause: any = {
      productTypeId: clothingProductType.id,
      isActive: true,
      deletedAt: null,
    };

    if (parentSlug) {
      // Find the parent category
      const parentCategory = await prisma.category.findFirst({
        where: {
          slug: parentSlug,
          isActive: true,
          deletedAt: null,
        },
      });

      if (!parentCategory) {
        return NextResponse.json({ data: [] });
      }

      // Get all categories that have this parent
      whereClause.parentId = parentCategory.id;
    } else {
      // If no parent specified, get top-level categories
      whereClause.parentId = null;
    }

    // Fetch categories with their children count
    const categories = await prisma.category.findMany({
      where: whereClause,
      include: {
        _count: {
          select: {
            children: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    // Filter to only leaf categories (categories with no children)
    const leafCategories = categories
      .filter((cat) => cat._count.children === 0)
      .map((cat) => ({
        slug: cat.slug,
        title: cat.name,
        description: cat.description || undefined,
      }));

    return NextResponse.json(
      { data: leafCategories },
      { headers: { 'Cache-Control': 'public, s-maxage=60' } }
    );
  } catch (error: any) {
    console.error('Leaf categories API error:', error);
    return NextResponse.json(
      { error: 'Failed to load categories', details: error?.message },
      { status: 500 }
    );
  }
}

