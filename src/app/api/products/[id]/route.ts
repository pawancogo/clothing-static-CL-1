/**
 * GET /api/products/:id
 * 
 * Get full product detail with all variants, images, attributes, reviews, etc.
 */

import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { getVariantStockStatus, getProductStockStatus } from '@/lib/stock-status';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let productId: string | undefined;
  try {
    const paramsResolved = await params;
    productId = paramsResolved.id;

    // Fetch product with all relations
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: {
          include: {
            productType: true
          }
        },
        brand: true,
        productType: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            leadTimeDays: true
          }
        },
        variants: {
          where: { isActive: true },
          include: {
            variantAttributes: {
              include: {
                attributeDefinition: true
              }
            }
          },
          orderBy: { createdAt: 'asc' }
        },
        productAttributes: {
          include: {
            attributeDefinition: true
          }
        },
        productStats: true,
        reviews: {
          where: { status: 'approved' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            },
            media: {
              orderBy: { orderIndex: 'asc' }
            },
            _count: {
              select: {
                helpfulVotes: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 10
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

    // If organization is not included but organizationId exists, fetch it separately
    let organization: { id: string; name: string; slug: string; leadTimeDays: number | null } | null = product.organization;
    if (!organization && product.organizationId) {
      try {
        organization = await prisma.organization.findUnique({
          where: { id: product.organizationId },
          select: {
            id: true,
            name: true,
            slug: true,
            leadTimeDays: true
          }
        });
      } catch (error) {
        console.warn('Error fetching organization:', error);
      }
    }

    // Get product stats (use denormalized stats if available, fallback to computed)
    const productStats = product.productStats ? {
      rating_avg: product.productStats.ratingAvg != null ? Number(product.productStats.ratingAvg) : null,
      rating_count: product.productStats.ratingCount ?? 0,
      review_count: product.productStats.reviewCount ?? (product._count?.reviews ?? 0),
      rating_distribution: product.productStats.ratingDistribution ?? null
    } : {
      rating_avg: product.rating != null ? Number(product.rating) : null,
      rating_count: product.reviewCount ?? 0,
      review_count: product._count?.reviews ?? 0,
      rating_distribution: null
    };

    // Get product images from unified Image table
    const productImages = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: productId
      },
      orderBy: [
        { isPrimary: 'desc' },
        { orderIndex: 'asc' }
      ]
    });

    // Get images for each variant (optional - handle errors gracefully)
    let variantImages: Array<any> = [];
    try {
      // Get variant IDs first
      const variantIds = product.variants.map(v => v.id);
      
      if (variantIds.length > 0) {
        const images = await prisma.image.findMany({
          where: {
            targetType: 'variant',
            targetId: { in: variantIds },
          },
          orderBy: [
            { targetId: 'asc' },
            { orderIndex: 'asc' },
          ],
        });
        
        variantImages = images.map(img => ({
          variant_id: img.targetId,
          id: img.id,
          s3_key: img.s3Key,
          alt_text: img.altText,
          order_index: img.orderIndex,
          is_primary: img.isPrimary,
          is_360_view: img.is360View,
          group_360_id: img.group360Id,
          video_360_url: img.video360Url,
          preview_video_url: img.previewVideoUrl,
          attribute_tags: img.attributeTags,
        }));
      }
    } catch (error) {
      console.warn('Error fetching variant images:', error);
      // Continue without variant images
    }

    // Get inventory for variants (optional - handle errors gracefully)
    let inventory: Array<any> = [];
    try {
      // Get variant IDs first
      const variantIds = product.variants.map(v => v.id);
      
      if (variantIds.length > 0) {
        const inventoryRecords = await prisma.inventory.findMany({
          where: {
            variantId: { in: variantIds },
          },
        });
        
        inventory = inventoryRecords.map(inv => ({
          variant_id: inv.variantId,
          location_id: inv.locationId,
          location_name: inv.locationName,
          quantity: Number(inv.quantity),
          reserved_quantity: Number(inv.reservedQuantity),
          available_quantity: Number(inv.availableQuantity),
        }));
      }
    } catch (error) {
      console.warn('Error fetching inventory:', error);
      // Continue without inventory data
    }

    // Get supplier products (optional - handle errors gracefully)
    // Note: This table may not exist in all database setups
    let supplierProducts: Array<any> = [];
    // Skip this query for now as the table structure may vary
    // supplierProducts = [];

    // Get active discounts (optional - handle errors gracefully)
    // Note: Using Prisma model instead of raw SQL to avoid column name issues
    let discounts: Array<any> = [];
    try {
      const categoryId = product.categoryId;
      const scopeConditions: any[] = [
        { scopeType: 'global' },
        { scopeType: 'product', scopeId: productId },
      ];
      
      if (categoryId) {
        scopeConditions.push({ scopeType: 'category', scopeId: categoryId });
      }
      
      const discountRecords = await prisma.discount.findMany({
        where: {
          isActive: true,
          OR: scopeConditions,
          AND: [
            {
              OR: [
                { startsAt: null },
                { startsAt: { lte: new Date() } },
              ],
            },
            {
              OR: [
                { endsAt: null },
                { endsAt: { gte: new Date() } },
              ],
            },
          ],
        },
        select: {
          id: true,
          code: true,
          name: true,
          discountType: true,
          discountValue: true,
          scopeType: true,
          scopeId: true,
        },
        orderBy: { stackingPriority: 'desc' },
      });
      
      discounts = discountRecords.map(d => ({
        id: d.id,
        code: d.code,
        name: d.name,
        discount_type: d.discountType,
        discount_value: Number(d.discountValue),
        scope_type: d.scopeType,
        scope_id: d.scopeId,
      }));
    } catch (error) {
      console.warn('Error fetching discounts:', error);
      // Continue without discounts
    }

    // Build attributes object (fallback to variant JSON attributes if needed)
    const attributes: Record<string, string[]> = {};
    // 1) Start with normalized productAttributes
    for (const attr of product.productAttributes) {
      const key = attr.attributeDefinition.key;
      if (!attributes[key]) {
        attributes[key] = [];
      }
      attributes[key].push(attr.value);
    }
    // 2) If some common attributes (like color/size/material) are missing, try to infer from variant JSON attributes
    const ensureAttribute = (key: string, value: string) => {
      if (!attributes[key]) {
        attributes[key] = [];
      }
      if (!attributes[key].includes(value)) {
        attributes[key].push(value);
      }
    };
    for (const variant of product.variants) {
      // @ts-ignore - attributes is a JSON field on variant
      const jsonAttrs = (variant as any).attributes as Record<string, string> | null;
      if (jsonAttrs) {
        for (const [k, v] of Object.entries(jsonAttrs)) {
          if (typeof v === 'string' && v.trim()) {
            ensureAttribute(k, v);
          }
        }
      }
    }

    // Group images by variant
    const imagesByVariant: Record<string, any[]> = {};
    for (const img of variantImages) {
      if (!imagesByVariant[img.variant_id]) {
        imagesByVariant[img.variant_id] = [];
      }
      imagesByVariant[img.variant_id].push({
        id: img.id,
        s3_key: img.s3_key,
        alt_text: img.alt_text,
        order_index: img.order_index,
        is_primary: img.is_primary,
        is_360_view: img.is_360_view,
        group_360_id: img.group_360_id,
        video_360_url: img.video_360_url,
        preview_video_url: img.preview_video_url,
        attribute_tags: img.attribute_tags
      });
    }

    // Group inventory by variant
    const inventoryByVariant: Record<string, any[]> = {};
    for (const inv of inventory) {
      if (!inventoryByVariant[inv.variant_id]) {
        inventoryByVariant[inv.variant_id] = [];
      }
      inventoryByVariant[inv.variant_id].push({
        location_id: inv.location_id,
        location_name: inv.location_name,
        quantity: Number(inv.quantity),
        reserved_quantity: Number(inv.reserved_quantity),
        available_quantity: Number(inv.available_quantity)
      });
    }

    // Build variants with images and inventory
    const variants = product.variants.map(variant => {
      const variantAttrs: Record<string, string> = {};
      for (const attr of variant.variantAttributes) {
        variantAttrs[attr.attributeDefinition.key] = attr.value;
      }

      // Fallback: also merge in JSON attributes field if normalized attributes are missing
      // @ts-ignore - attributes is a JSON field on variant
      const jsonAttrs = (variant as any).attributes as Record<string, string> | null;
      if (jsonAttrs) {
        for (const [k, v] of Object.entries(jsonAttrs)) {
          if (typeof v === 'string' && v.trim() && !variantAttrs[k]) {
            variantAttrs[k] = v;
          }
        }
      }

      const stockQuantity = Number(variant.stockQuantity ?? 0);
      const reservedQuantity = Number(variant.reservedQuantity ?? 0);
      const availableQuantity = stockQuantity - reservedQuantity;
      const inStock = availableQuantity > 0;

      // Calculate stock status (server-side only)
      const stockStatus = getVariantStockStatus(stockQuantity, reservedQuantity);

      return {
        id: variant.id,
        sku: variant.sku,
        name: variant.name,
        price: Number(variant.price),
        base_price: variant.basePrice ? Number(variant.basePrice) : Number(variant.price),
        compare_price: variant.comparePrice ? Number(variant.comparePrice) : null,
        currency: variant.currency || 'INR',
        cost_price: variant.costPrice ? Number(variant.costPrice) : null,
        stock_quantity: stockQuantity,
        reserved_quantity: reservedQuantity,
        available_quantity: availableQuantity,
        in_stock: inStock,
        stock_status: stockStatus, // Relative stock indicator from server
        weight: variant.weight ? Number(variant.weight) : null,
        barcode: variant.barcode,
        attributes: variantAttrs,
        images: imagesByVariant[variant.id] || [],
        inventory: inventoryByVariant[variant.id] || []
      };
    });

    // Calculate product-level stock status (best available variant)
    const productStockStatus = getProductStockStatus(
      product.variants.map(v => ({
        stockQuantity: v.stockQuantity ?? null,
        reservedQuantity: v.reservedQuantity ?? null,
      }))
    );

    // Build response
    const response = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      short_description: product.shortDescription,
      category: product.category ? {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug
      } : null,
      brand: product.brand ? {
        id: product.brand.id,
        name: product.brand.name
      } : null,
      supplier: organization ? {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        lead_time_days: organization.leadTimeDays
      } : null,
      attributes,
      variants,
      stock_status: productStockStatus, // Product-level stock status
      images: productImages.map(img => ({
        id: img.id,
        s3_key: img.s3Key,
        url: img.url,
        alt_text: img.altText,
        order_index: img.orderIndex,
        is_primary: img.isPrimary,
        thumbnail_key: img.thumbnailKey,
        medium_key: img.mediumKey,
        original_key: img.originalKey,
        is_360_view: img.is360View,
        group_360_id: img.group360Id,
        video_360_url: img.video360Url,
        preview_video_url: img.previewVideoUrl,
        attribute_tags: img.attributeTags
      })),
      // Group 360° images
      _360_views: productImages
        .filter(img => img.is360View && img.group360Id)
        .reduce((acc, img) => {
          const groupId = img.group360Id!;
          if (!acc[groupId]) {
            acc[groupId] = [];
          }
          acc[groupId].push({
            id: img.id,
            s3_key: img.s3Key,
            url: img.url,
            order_index: img.orderIndex
          });
          return acc;
        }, {} as Record<string, any[]>),
      price_min: Number(product.minPrice),
      price_max: Number(product.maxPrice),
      rating: {
        average: productStats.rating_avg ? Number(productStats.rating_avg) : null,
        count: productStats.rating_count || 0,
        distribution: productStats.rating_distribution || {}
      },
      reviews: product.reviews.map(review => ({
        id: review.id,
        user: {
          id: review.user.id,
          name: review.isAnonymous ? 'Anonymous' : review.user.name,
          image: review.isAnonymous ? null : review.user.image
        },
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        helpful_count: review._count.helpfulVotes,
        verified_purchase: review.verifiedPurchase,
        created_at: review.createdAt.toISOString(),
        media: review.media.map(m => ({
          id: m.id,
          s3_key: m.s3Key,
          url: m.url,
          media_type: m.mediaType,
          order_index: m.orderIndex
        }))
      })),
      review_count: productStats.review_count || 0,
      product_type: product.productType ? {
        key: product.productType.key,
        name: product.productType.name
      } : null,
      supplier_products: supplierProducts.map(sp => ({
        supplier_id: sp.supplier_id,
        cost_price: Number(sp.cost_price),
        lead_time_days: sp.lead_time_days
      })),
      discounts: discounts.map(d => ({
        id: d.id,
        code: d.code,
        name: d.name,
        type: d.discount_type,
        value: Number(d.discount_value),
        scope_type: d.scope_type,
        scope_id: d.scope_id
      })),
      status: product.status,
      is_active: product.isActive,
      created_at: product.createdAt.toISOString(),
      updated_at: product.updatedAt.toISOString()
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error('Error in GET /api/products/[id]:', error);
    console.error('Error details:', {
      message: error?.message,
      stack: error?.stack,
      productId: productId || 'unknown',
      name: error?.name,
    });
    return NextResponse.json(
      { 
        error: error?.message || 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? {
          stack: error?.stack,
          name: error?.name,
          productId: productId || 'unknown',
        } : undefined
      },
      { status: 500 }
    );
  }
}

