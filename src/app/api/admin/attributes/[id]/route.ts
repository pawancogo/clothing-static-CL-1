import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const updateAttributeDefinitionSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  type: z.enum(['TEXT', 'NUMBER', 'BOOLEAN', 'SELECT']).optional(),
  scope: z.enum(['PRODUCT', 'VARIANT']).optional(),
  productTypeId: z.string().uuid().optional().nullable(),
  widgetType: z.string().optional(),
  isMultiValued: z.boolean().optional(),
  isVariant: z.boolean().optional(),
  isRequired: z.boolean().optional(),
  isFilterable: z.boolean().optional(),
  isSearchable: z.boolean().optional(),
  order: z.number().int().optional(),
  description: z.string().optional().nullable(),
});

// GET - Get attribute definition by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const attribute = await prisma.attributeDefinition.findUnique({
      where: { id },
      include: {
        productType: true,
        attributeValues: {
          orderBy: { order: 'asc' },
        },
        _count: {
          select: {
            productAttributes: true,
            variantAttributes: true,
            categoryAttributes: true,
          },
        },
      },
    });

    if (!attribute) {
      return NextResponse.json(
        { error: 'Attribute definition not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(attribute);
  } catch (error) {
    console.error('Error fetching attribute definition:', error);
    return NextResponse.json(
      { error: 'Failed to fetch attribute definition' },
      { status: 500 }
    );
  }
}

// PATCH - Update attribute definition
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateAttributeDefinitionSchema.parse(body);

    const attribute = await prisma.attributeDefinition.update({
      where: { id },
      data: validatedData,
      include: {
        productType: true,
        attributeValues: {
          orderBy: { order: 'asc' },
        },
      },
    });

    return NextResponse.json(attribute);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error updating attribute definition:', error);
    return NextResponse.json(
      { error: 'Failed to update attribute definition' },
      { status: 500 }
    );
  }
}

// DELETE - Delete attribute definition
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if attribute is being used
    const usage = await prisma.attributeDefinition.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            productAttributes: true,
            variantAttributes: true,
            categoryAttributes: true,
          },
        },
      },
    });

    if (!usage) {
      return NextResponse.json(
        { error: 'Attribute definition not found' },
        { status: 404 }
      );
    }

    if (usage._count.productAttributes > 0 || 
        usage._count.variantAttributes > 0 || 
        usage._count.categoryAttributes > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete attribute definition that is in use',
          usage: usage._count,
        },
        { status: 400 }
      );
    }

    // Delete attribute values first
    await prisma.attributeValue.deleteMany({
      where: { attributeDefinitionId: id },
    });

    // Delete attribute definition
    await prisma.attributeDefinition.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting attribute definition:', error);
    return NextResponse.json(
      { error: 'Failed to delete attribute definition' },
      { status: 500 }
    );
  }
}


