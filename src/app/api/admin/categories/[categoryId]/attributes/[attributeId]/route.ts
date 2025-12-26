import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

const updateCategoryAttributeSchema = z.object({
  isRequired: z.boolean().optional(),
  order: z.number().int().optional(),
});

// PATCH - Update category attribute mapping
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ categoryId: string; attributeId: string }> }
) {
  try {
    const { categoryId, attributeId } = await params;
    const body = await request.json();
    const validatedData = updateCategoryAttributeSchema.parse(body);

    const categoryAttribute = await prisma.categoryAttributeDefinition.update({
      where: {
        categoryId_attributeDefinitionId: {
          categoryId,
          attributeDefinitionId: attributeId,
        },
      },
      data: validatedData,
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
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error updating category attribute:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update category attribute' },
      { status: 500 }
    );
  }
}


