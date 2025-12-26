import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const updateProductTypeSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  description: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

// GET - Get product type by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productType = await prisma.productType.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            categories: true,
            attributeDefinitions: true,
            products: true,
          },
        },
      },
    });

    if (!productType) {
      return NextResponse.json(
        { error: 'Product type not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(productType);
  } catch (error) {
    console.error('Error fetching product type:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product type' },
      { status: 500 }
    );
  }
}

// PATCH - Update product type
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateProductTypeSchema.parse(body);

    const productType = await prisma.productType.update({
      where: { id },
      data: validatedData,
      include: {
        _count: {
          select: {
            categories: true,
            attributeDefinitions: true,
            products: true,
          },
        },
      },
    });

    return NextResponse.json(productType);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error updating product type:', error);
    return NextResponse.json(
      { error: 'Failed to update product type' },
      { status: 500 }
    );
  }
}

// DELETE - Delete product type
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if product type is being used
    const usage = await prisma.productType.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            categories: true,
            attributeDefinitions: true,
            products: true,
          },
        },
      },
    });

    if (!usage) {
      return NextResponse.json(
        { error: 'Product type not found' },
        { status: 404 }
      );
    }

    if (usage._count.categories > 0 || 
        usage._count.attributeDefinitions > 0 || 
        usage._count.products > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete product type that is in use',
          usage: usage._count,
        },
        { status: 400 }
      );
    }

    // Delete product type
    await prisma.productType.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting product type:', error);
    return NextResponse.json(
      { error: 'Failed to delete product type' },
      { status: 500 }
    );
  }
}

