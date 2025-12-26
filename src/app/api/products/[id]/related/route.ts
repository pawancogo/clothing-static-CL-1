/**
 * GET /api/products/:id/related
 * 
 * Get related products based on category, brand, and attributes
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get('limit') || '8'), 20);

    // Get the product to find related ones
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        categoryId: true,
        brandId: true,
        productAttributes: {
          select: {
            attributeDefinitionId: true,
            value: true
          },
          take: 5 // Use top 5 attributes for matching
        }
      }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Build OR conditions for related products
    const whereConditions: any[] = [];

    // Same category
    if (product.categoryId) {
      whereConditions.push({ categoryId: product.categoryId });
    }

    // Same brand
    if (product.brandId) {
      whereConditions.push({ brandId: product.brandId });
    }

    // Same attributes (if any)
    if (product.productAttributes.length > 0) {
      const attributeConditions = product.productAttributes.map(attr => ({
        productAttributes: {
          some: {
            attributeDefinitionId: attr.attributeDefinitionId,
            value: attr.value
          }
        }
      }));
      whereConditions.push(...attributeConditions);
    }

    // Find related products
    const relatedProducts = await prisma.product.findMany({
      where: {
        id: { not: productId },
        isActive: true,
        status: 'APPROVED',
        deletedAt: null,
        OR: whereConditions.length > 0 ? whereConditions : undefined
      },
      include: {
        category: {
          select: {
            name: true,
            slug: true
          }
        },
        brand: {
          select: {
            name: true
          }
        },
        productStats: true,
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' }
        }
      },
      take: limit,
      orderBy: [
        { reviewCount: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    // Get primary images for related products
    const productIds = relatedProducts.map(p => p.id);
    const images = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: { in: productIds },
        isPrimary: true
      }
    });

    const imagesByProduct = images.reduce((acc, img) => {
      acc[img.targetId] = img;
      return acc;
    }, {} as Record<string, typeof images[0]>);

    // Transform response
    const transformed = relatedProducts.map(p => {
      const primaryImage = imagesByProduct[p.id];
      const stats = p.productStats || {
        ratingAvg: p.rating ? Number(p.rating) : null,
        ratingCount: p.reviewCount || 0
      };
      const minVariant = p.variants[0];

      // Calculate price range from all variants
      const allVariants = p.variants.length > 0 ? p.variants : [];
      const prices = allVariants.map(v => Number(v.price));
      const priceMin = prices.length > 0 ? Math.min(...prices) : Number(p.minPrice || 0);
      const priceMax = prices.length > 0 ? Math.max(...prices) : Number(p.maxPrice || priceMin);
      
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.shortDescription || p.description,
        category: {
          name: p.category.name,
          slug: p.category.slug
        },
        brand: p.brand ? {
          name: p.brand.name
        } : null,
        image: primaryImage ? {
          s3_key: primaryImage.s3Key,
          url: primaryImage.url,
          alt_text: primaryImage.altText,
          thumbnail_key: primaryImage.thumbnailKey
        } : null,
        price_min: priceMin,
        price_max: priceMax,
        compare_price: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
        currency: minVariant?.currency || 'INR',
        rating: {
          average: stats.ratingAvg ? Number(stats.ratingAvg) : null,
          count: stats.ratingCount || 0
        },
        in_stock: p.variants.some(v => (v.stockQuantity - v.reservedQuantity) > 0)
      };
    });

    return NextResponse.json({
      products: transformed,
      count: transformed.length
    });
  } catch (error) {
    console.error('Error in GET /api/products/[id]/related:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

