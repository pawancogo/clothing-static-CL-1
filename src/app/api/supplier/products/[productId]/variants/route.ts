import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const attributeSchema = z.object({
  key: z.string().min(1, 'Attribute key is required'),
  value: z.string().min(1, 'Attribute value is required'),
});

// Normalized variant attribute schema
const variantAttributeSchema = z.object({
  attributeDefinitionId: z.string().uuid('Invalid attribute definition ID'),
  value: z.string().min(1, 'Attribute value is required'),
});

const variantImageSchema = z.object({
  url: z.string().url('Invalid image URL'),
  alt: z.string().optional(),
  order: z.number().int().nonnegative().default(0),
  isPrimary: z.boolean().default(false),
});

const createVariantSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  name: z.string().optional(),
  price: z.number().positive('Price must be greater than 0'),
  comparePrice: z.number().positive().optional(),
  stockQuantity: z.number().int().nonnegative('Stock must be zero or greater'),
  weight: z.number().nonnegative().optional(),
  barcode: z.string().optional(),
  isActive: z.boolean().optional(),
  // Keep for backward compatibility
  attributes: z.array(attributeSchema).optional(),
  // New normalized attributes
  variantAttributes: z.array(variantAttributeSchema).optional(),
  images: z.array(variantImageSchema).max(5, 'Maximum 5 images allowed per variant').optional(),
});

function normalizeAttributes(attributes?: Array<z.infer<typeof attributeSchema>>) {
  if (!attributes) return {};

  return attributes.reduce<Record<string, string>>((acc, attr) => {
    acc[attr.key] = attr.value;
    return acc;
  }, {});
}

async function updateProductPriceRange(productId: string) {
  const stats = await prisma.productVariant.aggregate({
    where: {
      productId,
      isActive: true,
    },
    _min: { price: true },
    _max: { price: true },
  });

  await prisma.product.update({
    where: { id: productId },
    data: {
      minPrice: stats._min.price ?? 0,
      maxPrice: stats._max.price ?? 0,
    },
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId } = await params;

    const product = await prisma.product.findFirst({
      where: { id: productId, organizationId: payload.organizationId! },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = createVariantSchema.parse(body);

    // Ensure SKU is unique
    const existingVariant = await prisma.productVariant.findUnique({
      where: { sku: validatedData.sku },
    });

    if (existingVariant) {
      return NextResponse.json({ error: 'SKU is already in use' }, { status: 400 });
    }

    // Prepare images data
    const imagesData = validatedData.images?.map((img, index) => ({
      url: img.url,
      alt: img.alt,
      order: img.order ?? index,
      isPrimary: img.isPrimary || (index === 0 && !validatedData.images?.some(i => i.isPrimary)),
    })) || [];

    // Ensure at least one image is primary if images exist
    if (imagesData.length > 0 && !imagesData.some(img => img.isPrimary)) {
      imagesData[0].isPrimary = true;
    }

    // Prepare variant attributes data
    const variantAttributesData = validatedData.variantAttributes?.map((attr) => ({
      attributeDefinitionId: attr.attributeDefinitionId,
      value: attr.value,
    })) || [];

    // Also add attributes from legacy format if provided
    const legacyAttributes = normalizeAttributes(validatedData.attributes);
    if (Object.keys(legacyAttributes).length > 0 && variantAttributesData.length === 0) {
      // Try to find attribute definitions by key and create normalized attributes
      for (const [key, value] of Object.entries(legacyAttributes)) {
        const attrDef = await prisma.attributeDefinition.findUnique({
          where: { key },
        });
        if (attrDef && attrDef.scope === 'VARIANT') {
          variantAttributesData.push({
            attributeDefinitionId: attrDef.id,
            value: value as string,
          });
        }
      }
    }

    const variant = await prisma.productVariant.create({
      data: {
        productId,
        sku: validatedData.sku,
        name: validatedData.name,
        price: validatedData.price,
        comparePrice: validatedData.comparePrice,
        stockQuantity: validatedData.stockQuantity,
        weight: validatedData.weight,
        barcode: validatedData.barcode,
        isActive: validatedData.isActive ?? true,
        // Keep JSON for backward compatibility
        attributes: legacyAttributes,
        // Create normalized attributes
        variantAttributes: {
          create: variantAttributesData,
        },
        images: {
          create: imagesData,
        },
      },
      include: {
        images: {
          orderBy: [
            { isPrimary: 'desc' },
            { order: 'asc' },
          ],
        },
      },
    });

    await updateProductPriceRange(productId);

    return NextResponse.json({
      success: true,
      message: 'Variant created successfully',
      data: variant,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create variant error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create variant' },
      { status: 500 }
    );
  }
}

