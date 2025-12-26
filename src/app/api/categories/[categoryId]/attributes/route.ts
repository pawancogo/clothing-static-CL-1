import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/categories/[categoryId]/attributes
 * Get all attribute definitions for a category (product-level and variant-level)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  try {
    const { categoryId } = await params;

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, slug: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    // Get category attribute definitions
    const categoryAttributes = await prisma.categoryAttributeDefinition.findMany({
      where: {
        categoryId: category.id,
      },
      include: {
        attributeDefinition: {
          include: {
            attributeValues: {
              where: {
                isActive: true,
              },
              orderBy: {
                order: 'asc',
              },
            },
          },
        },
      },
      orderBy: {
        order: 'asc',
      },
    });

    // Separate product-level and variant-level attributes
    const productAttributes = categoryAttributes
      .filter((ca) => ca.attributeDefinition.scope === 'PRODUCT')
      .map((ca) => ({
        id: ca.attributeDefinition.id,
        key: ca.attributeDefinition.key,
        name: ca.attributeDefinition.name,
        type: ca.attributeDefinition.type,
        isRequired: ca.isRequired,
        isMultiValued: ca.attributeDefinition.isMultiValued ?? false,
        widgetType: ca.attributeDefinition.widgetType ?? 'text',
        order: ca.order,
        values: ca.attributeDefinition.attributeValues.map((av) => ({
          value: av.value,
          displayName: av.displayName || av.value,
        })),
      }));

    const variantAttributes = categoryAttributes
      .filter((ca) => ca.attributeDefinition.scope === 'VARIANT')
      .map((ca) => ({
        id: ca.attributeDefinition.id,
        key: ca.attributeDefinition.key,
        name: ca.attributeDefinition.name,
        type: ca.attributeDefinition.type,
        isRequired: ca.isRequired,
        isMultiValued: ca.attributeDefinition.isMultiValued ?? false,
        widgetType: ca.attributeDefinition.widgetType ?? 'text',
        order: ca.order,
        values: ca.attributeDefinition.attributeValues.map((av) => ({
          value: av.value,
          displayName: av.displayName || av.value,
        })),
      }));

    // Always include material attribute in product attributes if not already present
    const hasMaterial = productAttributes.some((attr) => attr.key === 'material');
    if (!hasMaterial) {
      // Try to find or create material attribute
      let materialAttr = await prisma.attributeDefinition.findUnique({
        where: { key: 'material' },
        include: {
          attributeValues: {
            where: {
              isActive: true,
            },
            orderBy: {
              order: 'asc',
            },
          },
        },
      });

      // If material attribute doesn't exist, create it with default values
      if (!materialAttr) {
        materialAttr = await prisma.attributeDefinition.create({
          data: {
            key: 'material',
            name: 'Material',
            type: 'SELECT',
            scope: 'PRODUCT',
            isFilterable: true,
            isSearchable: true,
            isMultiValued: true,
            widgetType: 'multiselect',
            order: 1,
            description: 'Fabric material (e.g., Cotton, Silk, Polyester)',
          },
          include: {
            attributeValues: true,
          },
        });

        // Create default material values
        const defaultMaterials = ['Cotton', 'Silk', 'Polyester', 'Linen', 'Wool', 'Denim', 'Chiffon', 'Georgette', 'Satin', 'Velvet'];
        for (const material of defaultMaterials) {
          await prisma.attributeValue.create({
            data: {
              attributeDefinitionId: materialAttr.id,
              value: material,
              displayName: material,
              order: defaultMaterials.indexOf(material),
              isActive: true,
            },
          });
        }

        // Fetch again with values
        materialAttr = await prisma.attributeDefinition.findUnique({
          where: { key: 'material' },
          include: {
            attributeValues: {
              where: {
                isActive: true,
              },
              orderBy: {
                order: 'asc',
              },
            },
          },
        });
      }

      if (materialAttr) {
        productAttributes.push({
          id: materialAttr.id,
          key: materialAttr.key,
          name: materialAttr.name,
          type: materialAttr.type,
          isRequired: false,
          isMultiValued: materialAttr.isMultiValued ?? false,
          widgetType: materialAttr.widgetType ?? 'multiselect',
          order: materialAttr.order || 0,
          values: materialAttr.attributeValues.map((av) => ({
            value: av.value,
            displayName: av.displayName || av.value,
          })),
        });
        // Sort by order
        productAttributes.sort((a, b) => a.order - b.order);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        productAttributes,
        variantAttributes,
      },
    });
  } catch (error: any) {
    console.error('Get category attributes error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch category attributes' },
      { status: 500 }
    );
  }
}


