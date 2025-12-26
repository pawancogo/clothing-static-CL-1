import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/products/search
 * Full-text search for products using PostgreSQL tsvector
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.trim() || '';
    const categoryId = searchParams.get('categoryId');
    const organizationId = searchParams.get('organizationId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const skip = (page - 1) * limit;

    if (!query) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    // Build where clause
    const where: any = {
      isActive: true,
      deletedAt: null,
      status: 'APPROVED', // Only show approved products
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (organizationId) {
      where.organizationId = organizationId;
    }

    // Full-text search using tsvector
    // Convert query to tsquery format
    const searchQuery = query
      .split(/\s+/)
      .map((term) => term.trim())
      .filter((term) => term.length > 0)
      .map((term) => `${term}:*`) // Prefix matching
      .join(' & ');

    // For now, use simple text search until search_vector is populated
    // Full-text search will be available after migration runs
    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { shortDescription: { contains: query, mode: 'insensitive' } },
      ];
    }

    // Get products with pagination (uses optimized indexes)
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { updatedAt: 'desc' },
          { createdAt: 'desc' },
        ],
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          brand: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          variants: {
            where: { isActive: true },
            take: 1,
            orderBy: { price: 'asc' },
            select: {
              id: true,
              price: true,
              comparePrice: true,
              stockQuantity: true,
            },
          },
          _count: {
            select: { variants: true },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    // Get images for products
    const productIds = products.map(p => p.id);
    const productImages = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: { in: productIds },
        isPrimary: true,
      },
      orderBy: { orderIndex: 'asc' },
    });

    const imageMap = new Map(productImages.map(img => [img.targetId, img]));

    // Transform products with images and pricing
    const transformedProducts = products.map((product) => {
      const image = imageMap.get(product.id);
      const minVariant = product.variants[0];
      
      const imageUrl = image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null);
      
      return {
        ...product,
        image: imageUrl,
        price: minVariant ? Number(minVariant.price) : product.minPrice ? Number(product.minPrice) : null,
        compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
        inStock: (minVariant?.stockQuantity || 0) > 0,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        products: transformedProducts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: any) {
    console.error('Product search error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to search products' },
      { status: 500 }
    );
  }
}

