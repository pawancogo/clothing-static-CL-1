import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const categorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  parentId: z.string().uuid().optional().nullable(),
  productTypeId: z.string().uuid().optional().nullable(),
  order: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

// GET - List all categories
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const parentId = searchParams.get('parentId');
    const productTypeId = searchParams.get('productTypeId');
    const isActive = searchParams.get('isActive');

    const where: any = {
      deletedAt: null,
    };

    if (parentId) {
      where.parentId = parentId;
    } else if (parentId === 'null') {
      where.parentId = null;
    }

    if (productTypeId) {
      where.productTypeId = productTypeId;
    }

    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const categories = await prisma.category.findMany({
      where,
      include: {
        parent: true,
        productType: true,
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST - Create new category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = categorySchema.parse(body);

    // Auto-generate slug if not provided
    let slug = validatedData.slug || slugify(validatedData.name);
    
    // Ensure slug is unique
    let uniqueSlug = slug;
    let counter = 1;
    while (await prisma.category.findUnique({ where: { slug: uniqueSlug } })) {
      uniqueSlug = `${slug}-${counter}`;
      counter++;
    }

    // Verify parent exists if provided
    if (validatedData.parentId) {
      const parent = await prisma.category.findUnique({
        where: { id: validatedData.parentId },
      });

      if (!parent) {
        return NextResponse.json(
          { error: 'Parent category not found' },
          { status: 400 }
        );
      }
    }

    // Verify product type exists if provided
    if (validatedData.productTypeId) {
      const productType = await prisma.productType.findUnique({
        where: { id: validatedData.productTypeId },
      });

      if (!productType) {
        return NextResponse.json(
          { error: 'Product type not found' },
          { status: 400 }
        );
      }
    }

    const category = await prisma.category.create({
      data: {
        name: validatedData.name,
        slug: uniqueSlug,
        description: validatedData.description || null,
        image: validatedData.image || null,
        parentId: validatedData.parentId || null,
        productTypeId: validatedData.productTypeId || null,
        order: validatedData.order || 0,
        isActive: validatedData.isActive ?? true,
      },
      include: {
        parent: true,
        productType: true,
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating category:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
}


