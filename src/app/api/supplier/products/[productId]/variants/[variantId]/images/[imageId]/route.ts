import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const updateVariantImageSchema = z.object({
  url: z.string().url('Invalid image URL').optional(),
  alt: z.string().optional(),
  order: z.number().int().nonnegative().optional(),
  isPrimary: z.boolean().optional(),
});

/**
 * PATCH /api/supplier/products/[productId]/variants/[variantId]/images/[imageId]
 * Update a variant image
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string; variantId: string; imageId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId, variantId, imageId } = await params;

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
    });

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    }

    // Verify image belongs to variant
    const image = await prisma.variantImage.findFirst({
      where: {
        id: imageId,
        variantId,
      },
    });

    if (!image) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = updateVariantImageSchema.parse(body);

    // If setting as primary, unset other primary images
    if (validatedData.isPrimary === true) {
      await prisma.variantImage.updateMany({
        where: {
          variantId,
          id: { not: imageId },
          isPrimary: true,
        },
        data: {
          isPrimary: false,
        },
      });
    }

    const updatedImage = await prisma.variantImage.update({
      where: { id: imageId },
      data: {
        ...(validatedData.url && { url: validatedData.url }),
        ...(validatedData.alt !== undefined && { alt: validatedData.alt }),
        ...(validatedData.order !== undefined && { order: validatedData.order }),
        ...(validatedData.isPrimary !== undefined && { isPrimary: validatedData.isPrimary }),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Image updated successfully',
      data: updatedImage,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update variant image error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update image' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/supplier/products/[productId]/variants/[variantId]/images/[imageId]
 * Delete a variant image
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string; variantId: string; imageId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId, variantId, imageId } = await params;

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

    // Verify variant belongs to product
    const variant = await prisma.productVariant.findFirst({
      where: {
        id: variantId,
        productId,
      },
    });

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    }

    // Verify image belongs to variant
    const image = await prisma.variantImage.findFirst({
      where: {
        id: imageId,
        variantId,
      },
    });

    if (!image) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    await prisma.variantImage.delete({
      where: { id: imageId },
    });

    // If deleted image was primary, set first remaining image as primary
    if (image.isPrimary) {
      const remainingImages = await prisma.variantImage.findMany({
        where: { variantId },
        orderBy: { order: 'asc' },
        take: 1,
      });

      if (remainingImages.length > 0) {
        await prisma.variantImage.update({
          where: { id: remainingImages[0].id },
          data: { isPrimary: true },
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Image deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete variant image error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete image' },
      { status: 500 }
    );
  }
}


