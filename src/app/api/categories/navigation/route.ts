import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

/**
 * GET /api/categories/navigation
 * Fetch categories for navigation with 3-level hierarchy (Parent -> Child -> Grandchild)
 */
export async function GET(request: NextRequest) {
  try {
    // Get clothing product type
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      console.warn('Clothing product type not found');
      return NextResponse.json({ data: [] });
    }

    // Fetch all categories for clothing product type
    const allCategories = await prisma.category.findMany({
      where: {
        productTypeId: clothingProductType.id,
        isActive: true,
        deletedAt: null,
      },
      include: {
        children: {
          where: {
            isActive: true,
            deletedAt: null,
          },
          include: {
            children: {
              where: {
                isActive: true,
                deletedAt: null,
              },
            },
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    // Filter to get only top-level categories (no parent) and sort children
    const topLevelCategories = allCategories
      .filter((cat) => !cat.parentId)
      .map((parent) => ({
        ...parent,
        children: (parent.children || [])
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((child) => ({
            ...child,
            children: (child.children || [])
              .sort((a, b) => (a.order || 0) - (b.order || 0)),
          })),
      }));

    // Helper function to shorten long category names
    const shortenName = (name: string): string => {
      // Common abbreviations for long category names
      const abbreviations: Record<string, string> = {
        'Infants & Toddlers': 'Infants',
        'Infants and Toddlers': 'Infants',
        'Innerwear & Sleepwear': 'Innerwear',
        'Innerwear and Sleepwear': 'Innerwear',
        'Sports & Active Wear': 'Sports & Active',
        'Sports and Active Wear': 'Sports & Active',
        'Beauty & Personal Care': 'Beauty & Care',
        'Beauty and Personal Care': 'Beauty & Care',
        'Unisex (Infants & Toddlers)': 'Unisex Infants',
      };
      
      // Check for exact matches first
      if (abbreviations[name]) {
        return abbreviations[name];
      }
      
      // Check for partial matches
      for (const [key, value] of Object.entries(abbreviations)) {
        if (name.includes(key)) {
          return name.replace(key, value);
        }
      }
      
      // If name is too long, truncate intelligently
      if (name.length > 25) {
        // Try to break at common separators
        const breakPoints = [' & ', ' and ', ' (', ' - '];
        for (const breakPoint of breakPoints) {
          if (name.includes(breakPoint)) {
            return name.split(breakPoint)[0];
          }
        }
        // Last resort: truncate
        return name.substring(0, 22) + '...';
      }
      
      return name;
    };

    // Transform to navigation structure
    const navigationData = topLevelCategories.map((parent) => ({
      id: parent.id,
      label: parent.name.toUpperCase(),
      href: `/products?category=${parent.slug}`, // Link to product listing with category filter
      subCategories: (parent.children || []).map((child) => ({
        id: child.id,
        label: shortenName(child.name),
        href: `/products?category=${child.slug}`, // Link to product listing with category filter
        items: (child.children || []).map((grandchild) => ({
          label: grandchild.name,
          href: `/products?category=${grandchild.slug}`, // Link to product listing with category filter
        })),
      })),
    }));

    // Add "All Products" as the first navigation item
    const allProductsNav = {
      id: 'all-products',
      label: 'ALL PRODUCTS',
      href: '/products',
      subCategories: [], // No subcategories for "All Products"
    };

    return NextResponse.json(
      { data: [allProductsNav, ...navigationData] },
      { headers: { 'Cache-Control': 'public, s-maxage=60' } }
    );
  } catch (error: any) {
    console.error('Categories navigation API error:', error);
    console.error('Error details:', {
      message: error?.message,
      stack: error?.stack,
    });
    return NextResponse.json(
      { error: 'Failed to load categories', details: error?.message },
      { status: 500 }
    );
  }
}

