/**
 * GET /api/filters
 * 
 * Returns attribute metadata + allowed values for product_type/category for UI
 * Used to build filter UI components
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const productType = searchParams.get('productType') || 'clothing';
    const categoryId = searchParams.get('categoryId');
    const categorySlug = searchParams.get('categorySlug') || searchParams.get('category');

    // Get product type
    const productTypeData = await prisma.$queryRaw<Array<{
      id: string;
      key: string;
      name: string;
    }>>`
      SELECT id, key, name
      FROM product_types
      WHERE key = ${productType}
      LIMIT 1
    `;

    if (productTypeData.length === 0) {
      return NextResponse.json(
        { error: 'Product type not found' },
        { status: 404 }
      );
    }

    const productTypeId = productTypeData[0].id;

    // Get category if provided
    let categoryData = null;
    if (categoryId || categorySlug) {
      const category = await prisma.category.findFirst({
        where: {
          OR: [
            { id: categoryId || undefined },
            { slug: categorySlug || undefined }
          ]
        }
      });

      if (category) {
        categoryData = {
          id: category.id,
          name: category.name,
          slug: category.slug
        };
      }
    }

    // Get attribute definitions for product type
    const attributeDefs = await prisma.attributeDefinition.findMany({
      where: {
        productTypeId: productTypeId,
        isFilterable: true
      },
      include: {
        attributeValues: {
          where: { isActive: true },
          orderBy: { order: 'asc' }
        }
      },
      orderBy: { order: 'asc' }
    });

    // If category provided, filter to category-specific attributes
    let categoryAttributes: string[] = [];
    if (categoryData) {
      try {
        const catAttrs = await prisma.categoryAttributeDefinition.findMany({
          where: {
            categoryId: categoryData.id
          },
          select: {
            attributeDefinitionId: true
          }
        });
        categoryAttributes = catAttrs.map(a => a.attributeDefinitionId);
      } catch (catAttrError: any) {
        console.warn('Error fetching category attributes:', catAttrError);
        // Continue without category-specific filtering
      }
    }

    // Build filters response
    const filters = attributeDefs
      .filter(attr => !categoryData || categoryAttributes.length === 0 || categoryAttributes.includes(attr.id))
      .map(attr => ({
        key: attr.key,
        name: attr.name,
        type: attr.type,
        scope: attr.scope,
        is_variant: attr.isVariant,
        is_multi_valued: attr.isMultiValued,
        widget_type: attr.widgetType || 'select',
        is_required: attr.isRequired,
        values: attr.attributeValues.map(av => ({
          value: av.value,
          display_name: av.displayName || av.value,
          order: av.order
        }))
      }));

    // Get price range for category/product type using Prisma aggregate
    let priceRangeData = { min_price: 0, max_price: 10000 };
    
    try {
      const whereClause: any = {
        isActive: true,
        status: 'APPROVED',
        deletedAt: null,
        productTypeId: productTypeId
      };

      if (categoryData) {
        whereClause.categoryId = categoryData.id;
      }

      const priceAggregate = await prisma.product.aggregate({
        where: whereClause,
        _min: {
          minPrice: true
        },
        _max: {
          maxPrice: true
        }
      });

      if (priceAggregate._min.minPrice !== null && priceAggregate._max.maxPrice !== null) {
        priceRangeData = {
          min_price: Number(priceAggregate._min.minPrice),
          max_price: Number(priceAggregate._max.maxPrice)
        };
      }
    } catch (priceError: any) {
      console.warn('Error fetching price range, using defaults:', priceError);
      console.warn('Price error details:', priceError?.message);
      // Continue with default price range
    }

    // Get suppliers/organizations with product counts
    // IMPORTANT: Match the same conditions as /api/products route
    // Don't filter by productTypeId unless explicitly needed - show all suppliers that have products
    let suppliers: Array<{ id: string; name: string; count: number }> = [];
    try {
      const whereClause: any = {
        isActive: true,
        status: 'APPROVED',
        deletedAt: null,
        organization: {
          status: 'ACTIVE',
          deletedAt: null
        }
      };

      // Match product listing API behavior - don't filter by productTypeId
      // The product listing API doesn't filter by productTypeId, so supplier filter shouldn't either
      if (categoryData) {
        // Get category and all its children recursively (same as product listing)
        const getAllCategoryIds = async (categoryId: string): Promise<string[]> => {
          const categoryIds: string[] = [categoryId];
          
          const getChildren = async (parentId: string): Promise<void> => {
            const children = await prisma.category.findMany({
              where: {
                parentId,
                isActive: true,
                deletedAt: null,
              },
              select: { id: true },
            });
            
            for (const child of children) {
              categoryIds.push(child.id);
              await getChildren(child.id);
            }
          };
          
          await getChildren(categoryId);
          return categoryIds;
        };

        const categoryIds = await getAllCategoryIds(categoryData.id);
        whereClause.categoryId = { in: categoryIds };
      }
      // Don't filter by productTypeId - show all suppliers that have products matching other filters

      const suppliersWithCounts = await prisma.product.groupBy({
        by: ['organizationId'],
        where: whereClause,
        _count: {
          id: true
        }
      });

      const organizationIds = suppliersWithCounts.map(s => s.organizationId).filter(id => id !== null);
      
      if (organizationIds.length === 0) {
        suppliers = [];
      } else {
        // Fetch all organizations that have products (including Platform)
        const organizations = await prisma.organization.findMany({
          where: {
            id: { in: organizationIds },
            status: 'ACTIVE',
            deletedAt: null
          },
          select: {
            id: true,
            name: true,
            slug: true
          }
        });

        const countMap = new Map(suppliersWithCounts.map(s => [s.organizationId, s._count.id]));
        suppliers = organizations
          .map(org => {
            // Use organization name, but if it looks like an email, use slug or format it better
            let displayName = org.name;
            if (!displayName || displayName.includes('@')) {
              // If name is email or missing, use slug formatted nicely
              displayName = org.slug
                .split('-')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
            }
            return {
              id: org.id,
              name: displayName,
              count: countMap.get(org.id) || 0
            };
          })
          .filter(s => s.count > 0 && s.name) // Only show organizations that have products
          .sort((a, b) => {
            // Sort Platform first, then alphabetically
            if (a.name.toLowerCase() === 'platform') return -1;
            if (b.name.toLowerCase() === 'platform') return 1;
            return a.name.localeCompare(b.name);
          });
      }
    } catch (supplierError: any) {
      console.warn('Error fetching suppliers, continuing without supplier filter:', supplierError);
    }

    return NextResponse.json({
      product_type: {
        key: productTypeData[0].key,
        name: productTypeData[0].name
      },
      category: categoryData,
      filters,
      suppliers,
      price_range: {
        min: Number(priceRangeData.min_price),
        max: Number(priceRangeData.max_price)
      }
    });
  } catch (error: any) {
    console.error('Error in GET /api/filters:', error);
    console.error('Error details:', {
      message: error?.message,
      stack: error?.stack,
      name: error?.name,
    });
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    );
  }
}

