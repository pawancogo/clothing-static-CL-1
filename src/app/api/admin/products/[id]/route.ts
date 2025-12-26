import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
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
  material: z.string().optional().nullable(),
  productAttributes: z.array(productAttributeSchema).optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
});

// GET - Get product details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || !userHasAdminRole(payload.roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        category: true,
        brand: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        productAttributes: {
          include: {
            attributeDefinition: true,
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
    console.error('Get product API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

// PATCH - Update product
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || !userHasAdminRole(payload.roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;

    // Verify product exists
    const existingProduct = await prisma.product.findUnique({
      where: {
        id,
        deletedAt: null,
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

    // Check slug uniqueness if slug is being updated (admin can update any product, so check globally)
    if (validatedData.slug && validatedData.slug !== existingProduct.slug) {
      const slugExists = await prisma.product.findFirst({
        where: {
          slug: validatedData.slug,
          organizationId: existingProduct.organizationId,
          deletedAt: null,
          NOT: { id },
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
        where: { productId: id },
      });

      // Create new product attributes
      if (validatedData.productAttributes.length > 0) {
        await prisma.productAttribute.createMany({
          data: validatedData.productAttributes.map((attr: any) => ({
            productId: id,
            attributeDefinitionId: attr.attributeDefinitionId,
            value: attr.value,
          })),
        });
      }
    }

    // Update product
    const product = await prisma.product.update({
      where: { id },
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

