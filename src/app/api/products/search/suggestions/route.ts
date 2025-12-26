/**
 * GET /api/products/search/suggestions
 * 
 * Search suggestions/autocomplete endpoint
 * Returns product names, categories, and brands matching the query
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get('q') || '';
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20);

    if (!q || q.length < 2) {
      return NextResponse.json({
        suggestions: [],
        categories: [],
        brands: []
      });
    }

    // Search products
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        status: 'APPROVED',
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        name: true,
        slug: true,
        category: {
          select: {
            name: true,
            slug: true
          }
        }
      },
      take: limit
    });

    // Search categories
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        name: true,
        slug: true
      },
      take: 5
    });

    // Search brands
    const brands = await prisma.brand.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        name: true,
        slug: true
      },
      take: 5
    });

    return NextResponse.json({
      suggestions: products.map(p => ({
        type: 'product',
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: p.category.name,
        url: `/products/${p.slug}`
      })),
      categories: categories.map(c => ({
        type: 'category',
        id: c.id,
        name: c.name,
        slug: c.slug,
        url: `/products?category=${c.slug}`
      })),
      brands: brands.map(b => ({
        type: 'brand',
        id: b.id,
        name: b.name,
        slug: b.slug,
        url: `/brands/${b.slug}`
      }))
    });
  } catch (error) {
    console.error('Error in GET /api/products/search/suggestions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

