import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const attributeValueSchema = z.object({
  value: z.string().min(1, 'Value is required'),
  displayName: z.string().optional().nullable(),
  order: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

// GET - Get all values for an attribute definition
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const values = await prisma.attributeValue.findMany({
      where: { attributeDefinitionId: id },
      orderBy: [{ order: 'asc' }, { value: 'asc' }],
    });

    return NextResponse.json(values);
  } catch (error) {
    console.error('Error fetching attribute values:', error);
    return NextResponse.json(
      { error: 'Failed to fetch attribute values' },
      { status: 500 }
    );
  }
}

// POST - Create new attribute value
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = attributeValueSchema.parse(body);

    // Check if value already exists for this attribute
    const existing = await prisma.attributeValue.findUnique({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: id,
          value: validatedData.value,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Attribute value already exists' },
        { status: 400 }
      );
    }

    const attributeValue = await prisma.attributeValue.create({
      data: {
        attributeDefinitionId: id,
        value: validatedData.value,
        displayName: validatedData.displayName || validatedData.value,
        order: validatedData.order || 0,
        isActive: validatedData.isActive ?? true,
      },
    });

    return NextResponse.json(attributeValue, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating attribute value:', error);
    return NextResponse.json(
      { error: 'Failed to create attribute value' },
      { status: 500 }
    );
  }
}


