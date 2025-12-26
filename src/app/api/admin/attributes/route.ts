import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const attributeDefinitionSchema = z.object({
  key: z.string().min(1, 'Key is required').regex(/^[a-z0-9_]+$/, 'Key must be lowercase alphanumeric with underscores'),
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['TEXT', 'NUMBER', 'BOOLEAN', 'SELECT']),
  scope: z.enum(['PRODUCT', 'VARIANT']),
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

// GET - List all attribute definitions
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const productTypeId = searchParams.get('productTypeId');
    const scope = searchParams.get('scope');

    const where: any = {};
    if (productTypeId) {
      where.productTypeId = productTypeId;
    }
    if (scope) {
      where.scope = scope;
    }

    const attributes = await prisma.attributeDefinition.findMany({
      where,
      include: {
        productType: true,
        attributeValues: {
          where: { isActive: true },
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
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json(attributes);
  } catch (error) {
    console.error('Error fetching attribute definitions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch attribute definitions' },
      { status: 500 }
    );
  }
}

// POST - Create new attribute definition
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = attributeDefinitionSchema.parse(body);

    // Check if key already exists
    const existing = await prisma.attributeDefinition.findUnique({
      where: { key: validatedData.key },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Attribute key already exists' },
        { status: 400 }
      );
    }

    const attribute = await prisma.attributeDefinition.create({
      data: {
        key: validatedData.key,
        name: validatedData.name,
        type: validatedData.type,
        scope: validatedData.scope,
        productTypeId: validatedData.productTypeId || null,
        widgetType: validatedData.widgetType || 'text',
        isMultiValued: validatedData.isMultiValued || false,
        isVariant: validatedData.isVariant || false,
        isRequired: validatedData.isRequired || false,
        isFilterable: validatedData.isFilterable ?? true,
        isSearchable: validatedData.isSearchable ?? true,
        order: validatedData.order || 0,
        description: validatedData.description || null,
      },
      include: {
        productType: true,
        attributeValues: true,
      },
    });

    return NextResponse.json(attribute, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating attribute definition:', error);
    return NextResponse.json(
      { error: 'Failed to create attribute definition' },
      { status: 500 }
    );
  }
}


