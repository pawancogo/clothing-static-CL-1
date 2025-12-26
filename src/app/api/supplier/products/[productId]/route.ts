import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const productAttributeSchema = z.object({
  attributeDefinitionId: z.string().uuid('Invalid attribute definition ID'),
  value: z.string().min(1, 'Attribute value is required'),
});

const updateProductSchema = z.object({
  name: z.string().min(1, 'Product name is required').optional(),
  slug: z.string().min(1, 'Product slug is required').optional(),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  categoryId: z.string().uuid('Invalid category ID').optional(),
  brandId: z.string().uuid('Invalid brand ID').optional().nullable(),
  sku: z.string().optional().nullable(),
  // Keep for backward compatibility (design is now variant-level)
  material: z.string().optional().nullable(),
  // New normalized attributes
  productAttributes: z.array(productAttributeSchema).optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
});

// GET - Get product details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId } = await params;

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        organizationId: payload.organizationId!,
      },
      include: {
        category: true,
        brand: true,
        images: {
          orderBy: { order: 'asc' },
        },
        variants: {
          include: {
            images: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: {
            orderItems: true,
            variants: true,
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: product,
    });
  } catch (error: any) {
    console.error('Get product error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

// PATCH - Update product
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId } = await params;

    // Verify product belongs to supplier
    const existingProduct = await prisma.product.findFirst({
      where: {
        id: productId,
        organizationId: payload.organizationId!,
      },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = updateProductSchema.parse(body);

    // Check slug uniqueness if slug is being updated
    if (validatedData.slug && validatedData.slug !== existingProduct.slug) {
      const slugExists = await prisma.product.findUnique({
        where: {
          organizationId_slug: {
            organizationId: payload.organizationId!,
            slug: validatedData.slug,
          },
        },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: 'Product with this slug already exists' },
          { status: 400 }
        );
      }
    }

    // Verify category if being updated
    let nextCategoryProductTypeId: string | null | undefined;
    if (validatedData.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: validatedData.categoryId },
        select: {
          id: true,
          productTypeId: true,
        },
      });

      if (!category) {
        return NextResponse.json(
          { error: 'Category not found' },
          { status: 400 }
        );
      }

      nextCategoryProductTypeId = category.productTypeId ?? null;
    }

    // Verify brand if being updated
    if (validatedData.brandId !== undefined) {
      if (validatedData.brandId) {
        const brand = await prisma.brand.findUnique({
          where: { id: validatedData.brandId },
        });

        if (!brand) {
          return NextResponse.json(
            { error: 'Brand not found' },
            { status: 400 }
          );
        }
      }
    }

    // Handle product attributes update
    if (validatedData.productAttributes !== undefined) {
      // Delete existing product attributes
      await prisma.productAttribute.deleteMany({
        where: { productId },
      });

      // Create new product attributes
      if (validatedData.productAttributes.length > 0) {
        await prisma.productAttribute.createMany({
          data: validatedData.productAttributes.map((attr: any) => ({
            productId,
            attributeDefinitionId: attr.attributeDefinitionId,
            value: attr.value,
          })),
        });
      }
    }

    // Update product
    const product = await prisma.product.update({
      where: { id: productId },
      data: {
        ...(validatedData.name && { name: validatedData.name }),
        ...(validatedData.slug && { slug: validatedData.slug }),
        ...(validatedData.description !== undefined && { description: validatedData.description }),
        ...(validatedData.shortDescription !== undefined && { shortDescription: validatedData.shortDescription }),
        ...(validatedData.categoryId && { 
          categoryId: validatedData.categoryId,
          productTypeId: nextCategoryProductTypeId ?? null,
        }),
        ...(validatedData.brandId !== undefined && { brandId: validatedData.brandId }),
        ...(validatedData.sku !== undefined && { sku: validatedData.sku }),
        // Keep for backward compatibility (design is now variant-level)
        ...(validatedData.material !== undefined && { material: validatedData.material }),
        ...(validatedData.metaTitle !== undefined && { metaTitle: validatedData.metaTitle }),
        ...(validatedData.metaDescription !== undefined && { metaDescription: validatedData.metaDescription }),
      },
      include: {
        category: true,
        brand: true,
        productAttributes: {
          include: {
            attributeDefinition: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update product error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update product' },
      { status: 500 }
    );
  }
}

// DELETE - Delete product (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/products');
    const { productId } = await params;

    // Verify product belongs to supplier
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        organizationId: payload.organizationId!,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check if product has any orders (should not delete if it has orders)
    const orderCount = await prisma.orderItem.count({
      where: {
        productId,
      },
    });

    if (orderCount > 0) {
      // Soft delete: deactivate product and all variants
      await prisma.$transaction([
        prisma.product.update({
          where: { id: productId },
          data: {
            deletedAt: new Date(),
            isActive: false,
          },
        }),
        prisma.productVariant.updateMany({
          where: { productId },
          data: {
            isActive: false,
            stockQuantity: 0,
          },
        }),
      ]);

      return NextResponse.json({
        success: true,
        message: 'Product deactivated successfully (cannot be fully deleted as it has orders). All variants have been deactivated.',
        deactivated: true,
      });
    }

    // Hard delete: product has no orders, safe to delete
    // Delete all variants first (they will be cascade deleted, but being explicit)
    // Then delete the product - variants will be cascade deleted due to onDelete: Cascade in schema
    await prisma.$transaction([
      prisma.productVariant.deleteMany({
        where: { productId },
      }),
      prisma.product.delete({
        where: { id: productId },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: 'Product and all associated variants deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete product error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete product' },
      { status: 500 }
    );
  }
}

