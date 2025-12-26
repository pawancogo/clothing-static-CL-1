// Supplier Product Management API
// POST /api/supplier/products - Create a new product
// GET /api/supplier/products - List supplier's products

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

// Product attribute schema
const productAttributeSchema = z.object({
  attributeDefinitionId: z.string().uuid('Invalid attribute definition ID'),
  value: z.string().min(1, 'Attribute value is required'),
});

// Product creation schema
const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  slug: z.string().min(1, 'Product slug is required'),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  categoryId: z.string().uuid('Invalid category ID'),
  brandId: z.string().uuid('Invalid brand ID').optional(),
  sku: z.string().optional(),
  // Keep for backward compatibility
  material: z.string().optional(),
  design: z.string().optional(),
  // New normalized attributes
  productAttributes: z.array(productAttributeSchema).optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

// POST - Create a new product
export async function POST(request: NextRequest) {
  try {
    // Verify supplier session and get organization
    const payload = await requireSupplierSession('/supplier/products');

    // Check if supplier organization is approved
    const organization = await prisma.organization.findUnique({
      where: { id: payload.organizationId },
      select: {
        id: true,
        status: true,
        onboardingStatus: true,
        verifiedBy: true,
        verifiedAt: true,
      },
    });

    if (!organization) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Check if supplier is approved
    if (organization.onboardingStatus !== 'APPROVED' || organization.status !== 'ACTIVE') {
      return NextResponse.json(
        {
          error: 'Your supplier account must be approved by an admin before you can add products',
          requiresApproval: true,
          organizationStatus: organization.status,
          onboardingStatus: organization.onboardingStatus,
        },
        { status: 403 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = createProductSchema.parse(body);

    // Check if product slug already exists for this organization
    const existingProduct = await prisma.product.findUnique({
      where: {
        organizationId_slug: {
          organizationId: payload.organizationId!,
          slug: validatedData.slug,
        },
      },
    });

    if (existingProduct) {
      return NextResponse.json(
        { error: 'Product with this slug already exists' },
        { status: 400 }
      );
    }

    // Verify category exists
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

    // Verify brand exists if provided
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

    // Prepare product attributes data
    const productAttributesData = validatedData.productAttributes?.map((attr) => ({
      attributeDefinitionId: attr.attributeDefinitionId,
      value: attr.value,
    })) || [];

    // Also add material and design as attributes if provided (for backward compatibility)
    if (validatedData.material) {
      // Find material attribute definition
      const materialAttr = await prisma.attributeDefinition.findUnique({
        where: { key: 'material' },
      });
      if (materialAttr && !productAttributesData.some(pa => pa.attributeDefinitionId === materialAttr.id)) {
        productAttributesData.push({
          attributeDefinitionId: materialAttr.id,
          value: validatedData.material,
        });
      }
    }
    if (validatedData.design) {
      // Find design attribute definition
      const designAttr = await prisma.attributeDefinition.findUnique({
        where: { key: 'design' },
      });
      if (designAttr && !productAttributesData.some(pa => pa.attributeDefinitionId === designAttr.id)) {
        productAttributesData.push({
          attributeDefinitionId: designAttr.id,
          value: validatedData.design,
        });
      }
    }

    // Create product (initially as DRAFT, will need admin approval)
    const product = await prisma.product.create({
      data: {
        organizationId: payload.organizationId!,
        categoryId: validatedData.categoryId,
        productTypeId: category.productTypeId,
        brandId: validatedData.brandId,
        name: validatedData.name,
        slug: validatedData.slug,
        description: validatedData.description,
        shortDescription: validatedData.shortDescription,
        sku: validatedData.sku,
        // Keep for backward compatibility
        material: validatedData.material,
        design: validatedData.design,
        metaTitle: validatedData.metaTitle,
        metaDescription: validatedData.metaDescription,
        status: 'DRAFT', // Products start as DRAFT, need admin approval
        minPrice: 0, // Will be updated when variants are added
        maxPrice: 0, // Will be updated when variants are added
        // Create normalized attributes
        productAttributes: {
          create: productAttributesData,
        },
      },
      include: {
        category: true,
        brand: true,
        productAttributes: {
          include: {
            attributeDefinition: true,
          },
        },
        organization: {
          select: {
            name: true,
            verifiedBy: true,
            verifiedAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create product error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create product' },
      { status: 500 }
    );
  }
}

// GET - List supplier's products
export async function GET(request: NextRequest) {
  try {
    // Verify supplier session
    const payload = await requireSupplierSession('/supplier/products');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '25');
    const status = searchParams.get('status');

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      organizationId: payload.organizationId!,
    };

    if (status) {
      where.status = status;
    }

    // Get products with pagination (using optimized indexes)
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: {
          ...where,
          deletedAt: null, // Only non-deleted products
        },
        skip,
        take: limit,
        orderBy: [
          { updatedAt: 'desc' },
          { createdAt: 'desc' },
        ],
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          brand: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          _count: {
            select: { 
              variants: true,
              orderItems: true,
            },
          },
        },
      }),
      prisma.product.count({ 
        where: {
          ...where,
          deletedAt: null,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: any) {
    console.error('List products error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to list products' },
      { status: 500 }
    );
  }
}

