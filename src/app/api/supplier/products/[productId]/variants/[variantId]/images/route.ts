import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const MAX_IMAGES_PER_VARIANT = 5;

const createVariantImageSchema = z.object({
  url: z.string().url('Invalid image URL'),
  alt: z.string().optional(),
  order: z.number().int().nonnegative().default(0),
  isPrimary: z.boolean().default(false),
});

/**
 * POST /api/supplier/products/[productId]/variants/[variantId]/images
 * Add an image to a variant (max 5 images per variant)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string; variantId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId, variantId } = await params;

    // Verify product belongs to supplier
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        organizationId: payload.organizationId!,
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Verify variant belongs to product
    const variant = await prisma.productVariant.findFirst({
      where: {
        id: variantId,
        productId,
      },
      include: {
        images: true,
      },
    });

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    }

    // Check image limit
    if (variant.images.length >= MAX_IMAGES_PER_VARIANT) {
      return NextResponse.json(
        { error: `Maximum ${MAX_IMAGES_PER_VARIANT} images allowed per variant` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = createVariantImageSchema.parse(body);

    // If this is marked as primary, unset other primary images
    if (validatedData.isPrimary) {
      await prisma.variantImage.updateMany({
        where: {
          variantId,
          isPrimary: true,
        },
        data: {
          isPrimary: false,
        },
      });
    }

    // If no primary image exists, make this one primary
    const hasPrimary = variant.images.some((img) => img.isPrimary);
    const shouldBePrimary = validatedData.isPrimary || !hasPrimary;

    const image = await prisma.variantImage.create({
      data: {
        variantId,
        url: validatedData.url,
        alt: validatedData.alt,
        order: validatedData.order,
        isPrimary: shouldBePrimary,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Image added successfully',
      data: image,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Add variant image error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to add image' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/supplier/products/[productId]/variants/[variantId]/images
 * Get all images for a variant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string; variantId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId, variantId } = await params;

    // Verify product belongs to supplier
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        organizationId: payload.organizationId,
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const images = await prisma.variantImage.findMany({
      where: {
        variantId,
      },
      orderBy: [
        { isPrimary: 'desc' },
        { order: 'asc' },
      ],
    });

    return NextResponse.json({
      success: true,
      data: images,
    });
  } catch (error: any) {
    console.error('Get variant images error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch images' },
      { status: 500 }
    );
  }
}


