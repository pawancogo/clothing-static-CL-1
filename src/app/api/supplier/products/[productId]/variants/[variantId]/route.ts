import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const attributeSchema = z.object({
  key: z.string().min(1, 'Attribute key is required'),
  value: z.string().min(1, 'Attribute value is required'),
});

const variantAttributeSchema = z.object({
  attributeDefinitionId: z.string().uuid('Invalid attribute definition ID'),
  value: z.string().min(1, 'Attribute value is required'),
});

const updateVariantSchema = z.object({
  name: z.string().optional(),
  price: z.number().positive().optional(),
  comparePrice: z.number().positive().optional().nullable(),
  stockQuantity: z.number().int().nonnegative().optional(),
  weight: z.number().nonnegative().optional().nullable(),
  barcode: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  // Legacy format
  attributes: z.array(attributeSchema).optional(),
  // New normalized variant attributes
  variantAttributes: z.array(variantAttributeSchema).optional(),
});

function normalizeAttributes(attributes?: Array<z.infer<typeof attributeSchema>>) {
  if (!attributes) return undefined;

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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string; variantId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId, variantId } = await params;

    const variant = await prisma.productVariant.findFirst({
      where: {
        id: variantId,
        product: {
          id: productId,
          organizationId: payload.organizationId!,
        },
      },
    });

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = updateVariantSchema.parse(body);

    const updateData: Record<string, any> = {};

    if (validatedData.name !== undefined) updateData.name = validatedData.name;
    if (validatedData.price !== undefined) updateData.price = validatedData.price;
    if (validatedData.comparePrice !== undefined)
      updateData.comparePrice = validatedData.comparePrice ?? null;
    if (validatedData.stockQuantity !== undefined)
      updateData.stockQuantity = validatedData.stockQuantity;
    if (validatedData.weight !== undefined) updateData.weight = validatedData.weight ?? null;
    if (validatedData.barcode !== undefined) updateData.barcode = validatedData.barcode ?? null;
    if (validatedData.isActive !== undefined) updateData.isActive = validatedData.isActive;
    if (validatedData.attributes) updateData.attributes = normalizeAttributes(validatedData.attributes);

    // Handle variant attributes update
    if (validatedData.variantAttributes !== undefined) {
      // Delete existing variant attributes
      await prisma.variantAttribute.deleteMany({
        where: { variantId },
      });

      // Create new variant attributes
      if (validatedData.variantAttributes.length > 0) {
        await prisma.variantAttribute.createMany({
          data: validatedData.variantAttributes.map((attr) => ({
            variantId,
            attributeDefinitionId: attr.attributeDefinitionId,
            value: attr.value,
          })),
        });
      }
    }

    const updatedVariant = await prisma.productVariant.update({
      where: { id: variantId },
      data: updateData,
      include: {
        variantAttributes: {
          include: {
            attributeDefinition: true,
          },
        },
      },
    });

    await updateProductPriceRange(productId);

    return NextResponse.json({
      success: true,
      message: 'Variant updated successfully',
      data: updatedVariant,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update variant error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update variant' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string; variantId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId, variantId } = await params;

    const variant = await prisma.productVariant.findFirst({
      where: {
        id: variantId,
        product: {
          id: productId,
          organizationId: payload.organizationId!,
        },
      },
    });

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    }

    // Check if variant has any orders (should not delete if it has orders)
    const orderCount = await prisma.orderItem.count({
      where: { variantId },
    });

    if (orderCount > 0) {
      // Soft delete: deactivate instead of hard delete
      await prisma.productVariant.update({
        where: { id: variantId },
        data: {
          isActive: false,
          stockQuantity: 0,
        },
      });

      await updateProductPriceRange(productId);

      return NextResponse.json({
        success: true,
        message: 'Variant deactivated successfully (cannot be deleted as it has orders)',
        deactivated: true,
      });
    }

    // Hard delete: variant has no orders, safe to delete
    await prisma.productVariant.delete({
      where: { id: variantId },
    });

    await updateProductPriceRange(productId);

    return NextResponse.json({
      success: true,
      message: 'Variant deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete variant error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete variant' },
      { status: 500 }
    );
  }
}

