import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

const categoryAttributeSchema = z.object({
  attributeDefinitionId: z.string().uuid(),
  isRequired: z.boolean().optional().default(false),
  order: z.number().int().optional().default(0),
});

// GET - Get all attributes for a category
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  try {
    const { categoryId } = await params;

    const categoryAttributes = await prisma.categoryAttributeDefinition.findMany({
      where: { categoryId },
      include: {
        attributeDefinition: {
          include: {
            attributeValues: {
              where: { isActive: true },
              orderBy: { order: 'asc' },
            },
            productType: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: categoryAttributes,
    });
  } catch (error: any) {
    console.error('Error fetching category attributes:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch category attributes' },
      { status: 500 }
    );
  }
}

// POST - Add an attribute to a category
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  try {
    const { categoryId } = await params;
    const body = await request.json();
    const validatedData = categoryAttributeSchema.parse(body);

    // Check if mapping already exists
    const existing = await prisma.categoryAttributeDefinition.findUnique({
      where: {
        categoryId_attributeDefinitionId: {
          categoryId,
          attributeDefinitionId: validatedData.attributeDefinitionId,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Attribute already mapped to this category' },
        { status: 400 }
      );
    }

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    // Verify attribute definition exists
    const attributeDef = await prisma.attributeDefinition.findUnique({
      where: { id: validatedData.attributeDefinitionId },
    });

    if (!attributeDef) {
      return NextResponse.json(
        { error: 'Attribute definition not found' },
        { status: 404 }
      );
    }

    const categoryAttribute = await prisma.categoryAttributeDefinition.create({
      data: {
        categoryId,
        attributeDefinitionId: validatedData.attributeDefinitionId,
        isRequired: validatedData.isRequired,
        order: validatedData.order,
      },
      include: {
        attributeDefinition: {
          include: {
            attributeValues: {
              where: { isActive: true },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: categoryAttribute,
    }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error adding category attribute:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to add category attribute' },
      { status: 500 }
    );
  }
}

// DELETE - Remove an attribute from a category
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  try {
    const { categoryId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const attributeDefinitionId = searchParams.get('attributeDefinitionId');

    if (!attributeDefinitionId) {
      return NextResponse.json(
        { error: 'attributeDefinitionId is required' },
        { status: 400 }
      );
    }

    await prisma.categoryAttributeDefinition.delete({
      where: {
        categoryId_attributeDefinitionId: {
          categoryId,
          attributeDefinitionId,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Attribute removed from category',
    });
  } catch (error: any) {
    console.error('Error removing category attribute:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to remove category attribute' },
      { status: 500 }
    );
  }
}


