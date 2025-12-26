import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const updateAttributeValueSchema = z.object({
  value: z.string().min(1, 'Value is required').optional(),
  displayName: z.string().optional().nullable(),
  order: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

// PATCH - Update attribute value
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ valueId: string }> }
) {
  try {
    const { valueId } = await params;
    const body = await request.json();
    const validatedData = updateAttributeValueSchema.parse(body);

    const attributeValue = await prisma.attributeValue.update({
      where: { id: valueId },
      data: validatedData,
    });

    return NextResponse.json(attributeValue);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error updating attribute value:', error);
    return NextResponse.json(
      { error: 'Failed to update attribute value' },
      { status: 500 }
    );
  }
}

// DELETE - Delete attribute value
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ valueId: string }> }
) {
  try {
    const { valueId } = await params;

    await prisma.attributeValue.delete({
      where: { id: valueId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting attribute value:', error);
    return NextResponse.json(
      { error: 'Failed to delete attribute value' },
      { status: 500 }
    );
  }
}


