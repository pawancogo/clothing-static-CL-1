/**
 * GET /api/products/:id/quick-view
 * 
 * Quick view endpoint - returns minimal product data for modal/popup
 * Optimized for fast loading
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getVariantStockStatus, getProductStockStatus } from '@/lib/stock-status';

const prisma = new PrismaClient();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;

    // Fetch minimal product data
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        minPrice: true,
        maxPrice: true,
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
        productStats: {
          select: {
            ratingAvg: true,
            ratingCount: true
          }
        },
        variants: {
          where: { isActive: true },
          select: {
            id: true,
            sku: true,
            price: true,
            basePrice: true,
            comparePrice: true,
            currency: true,
            stockQuantity: true,
            reservedQuantity: true,
            variantAttributes: {
              select: {
                attributeDefinition: {
                  select: {
                    key: true,
                    name: true
                  }
                },
                value: true
              }
            }
          },
          take: 10,
          orderBy: { price: 'asc' }
        },
        _count: {
          select: {
            reviews: true
          }
        }
      }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Get primary image
    const primaryImage = await prisma.image.findFirst({
      where: {
        targetType: 'product',
        targetId: productId,
        isPrimary: true
      },
      select: {
        id: true,
        s3Key: true,
        url: true,
        altText: true,
        thumbnailKey: true,
        mediumKey: true
      }
    });

    // Get a few more images for gallery
    const galleryImages = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: productId
      },
      select: {
        id: true,
        s3Key: true,
        url: true,
        altText: true,
        thumbnailKey: true,
        mediumKey: true,
        orderIndex: true
      },
      take: 5,
      orderBy: [
        { isPrimary: 'desc' },
        { orderIndex: 'asc' }
      ]
    });

    const stats = product.productStats || {
      ratingAvg: null,
      ratingCount: 0
    };

    // Build variant options (for size/color selection)
    const variantOptions: Record<string, string[]> = {};
    for (const variant of product.variants) {
      for (const attr of variant.variantAttributes) {
        const key = attr.attributeDefinition.key;
        if (!variantOptions[key]) {
          variantOptions[key] = [];
        }
        if (!variantOptions[key].includes(attr.value)) {
          variantOptions[key].push(attr.value);
        }
      }
    }

    return NextResponse.json({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.shortDescription,
      category: product.category ? {
        name: product.category.name,
        slug: product.category.slug
      } : null,
      brand: product.brand ? {
        name: product.brand.name
      } : null,
      image: primaryImage ? {
        id: primaryImage.id,
        s3_key: primaryImage.s3Key,
        url: primaryImage.url,
        alt_text: primaryImage.altText,
        thumbnail_key: primaryImage.thumbnailKey,
        medium_key: primaryImage.mediumKey
      } : null,
      gallery: galleryImages.map(img => ({
        id: img.id,
        s3_key: img.s3Key,
        url: img.url,
        alt_text: img.altText,
        thumbnail_key: img.thumbnailKey,
        medium_key: img.mediumKey
      })),
      price: {
        min: Number(product.minPrice),
        max: Number(product.maxPrice),
        currency: product.variants[0]?.currency || 'INR'
      },
      variants: product.variants.map(v => ({
        id: v.id,
        sku: v.sku,
        price: Number(v.price),
        base_price: v.basePrice ? Number(v.basePrice) : Number(v.price),
        compare_price: v.comparePrice ? Number(v.comparePrice) : null,
        currency: v.currency || 'INR',
        in_stock: (v.stockQuantity - v.reservedQuantity) > 0,
        available_quantity: v.stockQuantity - v.reservedQuantity,
        stock_status: getVariantStockStatus(
          v.stockQuantity,
          v.reservedQuantity
        ), // Relative stock indicator from server
        attributes: v.variantAttributes.reduce((acc, attr) => {
          acc[attr.attributeDefinition.key] = attr.value;
          return acc;
        }, {} as Record<string, string>)
      })),
      variant_options: variantOptions,
      rating: {
        average: stats.ratingAvg ? Number(stats.ratingAvg) : null,
        count: stats.ratingCount || 0
      },
      review_count: product._count.reviews,
      in_stock: product.variants.some(v => (v.stockQuantity - v.reservedQuantity) > 0),
      stock_status: getProductStockStatus(
        product.variants.map(v => ({
          stockQuantity: v.stockQuantity,
          reservedQuantity: v.reservedQuantity,
        }))
      ), // Product-level stock status
      url: `/products/${product.slug}`
    });
  } catch (error) {
    console.error('Error in GET /api/products/[id]/quick-view:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

