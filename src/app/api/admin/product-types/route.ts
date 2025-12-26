import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const productTypeSchema = z.object({
  key: z.string().min(1, 'Key is required').regex(/^[a-z0-9_-]+$/, 'Key must be lowercase alphanumeric with hyphens/underscores'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

// GET - List all product types
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const isActive = searchParams.get('isActive');

    const where: any = {};
    if (isActive !== null) {
      where.isActive = isActive === 'true';
    }

    const productTypes = await prisma.productType.findMany({
      where,
      include: {
        _count: {
          select: {
            categories: true,
            attributeDefinitions: true,
            products: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(productTypes);
  } catch (error) {
    console.error('Error fetching product types:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product types' },
      { status: 500 }
    );
  }
}

// POST - Create new product type
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = productTypeSchema.parse(body);

    // Check if key already exists
    const existing = await prisma.productType.findUnique({
      where: { key: validatedData.key },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Product type key already exists' },
        { status: 400 }
      );
    }

    const productType = await prisma.productType.create({
      data: {
        key: validatedData.key,
        name: validatedData.name,
        description: validatedData.description || null,
        isActive: validatedData.isActive ?? true,
      },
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

    return NextResponse.json(productType, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating product type:', error);
    return NextResponse.json(
      { error: 'Failed to create product type' },
      { status: 500 }
    );
  }
}

