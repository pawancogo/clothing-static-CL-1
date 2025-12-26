/**
 * POST /api/products
 * 
 * Admin endpoint to create a new product with variants, images, and attributes
 * Validates attributes, creates product + variants + images + attribute_values
 * Emits outbox event for search index sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';

const prisma = new PrismaClient();

interface CreateProductRequest {
  organizationId: string;
  categoryId: string;
  brandId?: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  status?: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED';
  productAttributes?: Array<{
    attributeKey: string;
    values: string[];
  }>;
  variants: Array<{
    sku: string;
    name?: string;
    price: number;
    basePrice?: number;
    comparePrice?: number;
    costPrice?: number;
    currency?: string;
    stockQuantity?: number;
    weight?: number;
    barcode?: string;
    variantAttributes?: Array<{
      attributeKey: string;
      value: string;
    }>;
  }>;
  images?: Array<{
    s3_key: string;
    alt_text?: string;
    order_index?: number;
    is_primary?: boolean;
    target_type: 'product' | 'variant';
    target_id?: string; // variant_id if target_type is 'variant'
    attribute_tags?: Record<string, string[]>;
    is_360_view?: boolean;
    group_360_id?: string;
    video_360_url?: string;
    preview_video_url?: string;
  }>;
  supplierProducts?: Array<{
    supplierId: string;
    costPrice: number;
    leadTimeDays?: number;
  }>;
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication (admin or supplier)
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body: CreateProductRequest = await request.json();

    // Validate required fields
    if (!body.organizationId || !body.categoryId || !body.name || !body.slug || !body.variants || body.variants.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate SKU uniqueness
    const existingSkus = await prisma.productVariant.findMany({
      where: {
        sku: { in: body.variants.map(v => v.sku) }
      },
      select: { sku: true }
    });

    if (existingSkus.length > 0) {
      return NextResponse.json(
        { error: `Duplicate SKUs: ${existingSkus.map(s => s.sku).join(', ')}` },
        { status: 400 }
      );
    }

    // Validate attributes exist
    if (body.productAttributes) {
      for (const attr of body.productAttributes) {
        const attrDef = await prisma.attributeDefinition.findUnique({
          where: { key: attr.attributeKey }
        });

        if (!attrDef) {
          return NextResponse.json(
            { error: `Attribute definition not found: ${attr.attributeKey}` },
            { status: 400 }
          );
        }
      }
    }

    // Validate variant attributes
    for (const variant of body.variants) {
      if (variant.variantAttributes) {
        for (const attr of variant.variantAttributes) {
          const attrDef = await prisma.attributeDefinition.findUnique({
            where: { key: attr.attributeKey }
          });

          if (!attrDef) {
            return NextResponse.json(
              { error: `Attribute definition not found: ${attr.attributeKey}` },
              { status: 400 }
            );
          }
        }
      }
    }

    // Create product in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create product
      const product = await tx.product.create({
        data: {
          organizationId: body.organizationId,
          categoryId: body.categoryId,
          brandId: body.brandId,
          name: body.name,
          slug: body.slug,
          description: body.description,
          shortDescription: body.shortDescription,
          status: body.status || 'DRAFT',
          isActive: true,
          minPrice: Math.min(...body.variants.map(v => v.price)),
          maxPrice: Math.max(...body.variants.map(v => v.price))
        }
      });

      // Create product attributes
      if (body.productAttributes) {
        for (const attr of body.productAttributes) {
          const attrDef = await tx.attributeDefinition.findUnique({
            where: { key: attr.attributeKey }
          });

          if (attrDef) {
            for (const value of attr.values) {
              await tx.productAttribute.create({
                data: {
                  productId: product.id,
                  attributeDefinitionId: attrDef.id,
                  value
                }
              });
            }
          }
        }
      }

      // Create variants
      const createdVariants = [];
      for (const variantData of body.variants) {
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: variantData.sku,
            name: variantData.name,
            price: variantData.price,
            basePrice: variantData.basePrice || variantData.price,
            comparePrice: variantData.comparePrice,
            costPrice: variantData.costPrice,
            currency: variantData.currency || 'INR',
            stockQuantity: variantData.stockQuantity || 0,
            weight: variantData.weight,
            barcode: variantData.barcode,
            isActive: true
          }
        });

        // Create variant attributes
        if (variantData.variantAttributes) {
          for (const attr of variantData.variantAttributes) {
            const attrDef = await tx.attributeDefinition.findUnique({
              where: { key: attr.attributeKey }
            });

            if (attrDef) {
              await tx.variantAttribute.create({
                data: {
                  variantId: variant.id,
                  attributeDefinitionId: attrDef.id,
                  value: attr.value
                }
              });
            }
          }
        }

        createdVariants.push(variant);
      }

      // Create images
      if (body.images) {
        for (const imageData of body.images) {
          const targetId = imageData.target_type === 'variant' 
            ? imageData.target_id || createdVariants[0]?.id
            : product.id;

          if (!targetId) continue;

          await tx.$executeRaw`
            INSERT INTO images (
              id, target_type, target_id, s3_key, alt_text, order_index, is_primary,
              attribute_tags, is_360_view, group_360_id, video_360_url, preview_video_url, created_at
            )
            VALUES (
              gen_random_uuid(),
              ${imageData.target_type},
              ${targetId}::uuid,
              ${imageData.s3_key},
              ${imageData.alt_text || null},
              ${imageData.order_index || 0},
              ${imageData.is_primary || false},
              ${imageData.attribute_tags ? JSON.stringify(imageData.attribute_tags) : null}::jsonb,
              ${imageData.is_360_view || false},
              ${imageData.group_360_id ? imageData.group_360_id : null}::uuid,
              ${imageData.video_360_url || null},
              ${imageData.preview_video_url || null},
              NOW()
            )
          `;
        }
      }

      // Create supplier products
      if (body.supplierProducts) {
        for (const sp of body.supplierProducts) {
          await tx.$executeRaw`
            INSERT INTO supplier_products (id, supplier_id, product_id, cost_price, lead_time_days, is_active, created_at, updated_at)
            VALUES (gen_random_uuid(), ${sp.supplierId}::uuid, ${product.id}::uuid, ${sp.costPrice}, ${sp.leadTimeDays || 7}, true, NOW(), NOW())
            ON CONFLICT DO NOTHING
          `;
        }
      }

      // Emit outbox event (trigger will handle this, but we can also do it explicitly)
      await tx.$executeRaw`
        SELECT emit_outbox_event(
          'product.created',
          'product',
          ${product.id}::uuid,
          ${JSON.stringify({ productId: product.id, name: product.name })}::jsonb,
          ${JSON.stringify({ created_by: payload.userId })}::jsonb
        )
      `;

      return { product, variants: createdVariants };
    });

    return NextResponse.json({
      success: true,
      product: {
        id: result.product.id,
        name: result.product.name,
        slug: result.product.slug
      },
      variants: result.variants.map(v => ({
        id: v.id,
        sku: v.sku
      }))
    }, { status: 201 });

  } catch (error) {
    console.error('Error in POST /api/products:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

