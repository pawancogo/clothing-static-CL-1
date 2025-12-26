/**
 * GET /api/products
 * 
 * Product listing with faceted search, filtering, pagination, and sorting
 * 
 * Query Parameters:
 * - q: Search query string
 * - category: Category slug or ID
 * - filters: JSON string of filters (e.g., {"color": ["Blue"], "price_min": 500})
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 * - sort: Sort field and direction (e.g., "price_asc", "rating_desc", "created_desc")
 * - facets: Comma-separated list of facets to return counts for
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { MeiliSearch } from 'meilisearch';
import { getVariantStockStatus, getProductStockStatus } from '@/lib/stock-status';

// Initialize Meilisearch client (fallback to DB if not available)
let searchClient: MeiliSearch | null = null;
try {
  if (process.env.MEILISEARCH_HOST) {
    searchClient = new MeiliSearch({
      host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
      apiKey: process.env.MEILISEARCH_API_KEY
    });
  }
} catch (error) {
  console.warn('Meilisearch initialization failed, using DB fallback:', error);
  searchClient = null;
}

interface FilterParams {
  color?: string[];
  material?: string[];
  pattern?: string[];
  size?: string[];
  price_min?: number;
  price_max?: number;
  in_stock?: boolean;
  supplier_ids?: string[];
  rating_min?: number;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get('q') || '';
    const category = searchParams.get('category');
    const type = searchParams.get('type'); // featured, trending, new, offers
    const filtersParam = searchParams.get('filters');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const sort = searchParams.get('sort') || 'created_desc';
    const facetsParam = searchParams.get('facets');

    // Parse filters
    let filters: FilterParams = {};
    if (filtersParam) {
      try {
        filters = JSON.parse(filtersParam);
      } catch (e) {
        return NextResponse.json(
          { error: 'Invalid filters JSON' },
          { status: 400 }
        );
      }
    }

    // Parse facets
    const requestedFacets = facetsParam ? facetsParam.split(',') : [];

    // For now, always use the database-backed search which returns one entry per product
    // (Meilisearch index may be variant-level and is not desired for the customer UX).
    return await searchWithDatabase({
      q,
      category,
      type,
      filters,
      page,
      limit,
      sort,
      facets: requestedFacets
    });
  } catch (error: any) {
    console.error('Error in GET /api/products:', error);
    console.error('Error stack:', error?.stack);
    return NextResponse.json(
      { 
        error: 'Failed to fetch products',
        message: process.env.NODE_ENV === 'development' ? error?.message : undefined,
        details: process.env.NODE_ENV === 'development' ? {
          stack: error?.stack,
          name: error?.name
        } : undefined
      },
      { status: 500 }
    );
  }
}

async function searchWithMeilisearch(params: {
  q: string;
  category: string | null;
  filters: FilterParams;
  page: number;
  limit: number;
  sort: string;
  facets: string[];
}) {
  const { q, category, filters, page, limit, sort, facets } = params;
  const index = searchClient!.index('products');

  // Build filter array
  const filterArray: string[] = [];

  if (category) {
    filterArray.push(`category.slug = ${category}`);
  }

  if (filters.color && filters.color.length > 0) {
    filterArray.push(`attributes.color IN [${filters.color.map(c => `"${c}"`).join(', ')}]`);
  }

  if (filters.material && filters.material.length > 0) {
    filterArray.push(`attributes.material IN [${filters.material.map(m => `"${m}"`).join(', ')}]`);
  }

  if (filters.pattern && filters.pattern.length > 0) {
    filterArray.push(`attributes.pattern IN [${filters.pattern.map(p => `"${p}"`).join(', ')}]`);
  }

  if (filters.size && filters.size.length > 0) {
    filterArray.push(`variants.attributes.size IN [${filters.size.map(s => `"${s}"`).join(', ')}]`);
  }

  if (filters.price_min !== undefined) {
    filterArray.push(`price_min >= ${filters.price_min}`);
  }

  if (filters.price_max !== undefined) {
    filterArray.push(`price_max <= ${filters.price_max}`);
  }

  if (filters.in_stock !== undefined) {
    filterArray.push(`in_stock = ${filters.in_stock}`);
  }

  if (filters.rating_min !== undefined) {
    filterArray.push(`rating_avg >= ${filters.rating_min}`);
  }

  // Parse sort
  const [sortField, sortDirection] = parseSort(sort);

  // Search
  const results = await index.search(q, {
    filter: filterArray.length > 0 ? filterArray : undefined,
    facets: facets.length > 0 ? facets : undefined,
    sort: sortField ? [`${sortField}:${sortDirection}`] : undefined,
    limit,
    offset: (page - 1) * limit
  });

  return NextResponse.json({
    products: results.hits,
    pagination: {
      page,
      limit,
      total: results.estimatedTotalHits,
      totalPages: Math.ceil(results.estimatedTotalHits / limit)
    },
    facets: results.facetDistribution || {},
    query: q,
    filters
  });
}

async function searchWithDatabase(params: {
  q: string;
  category: string | null;
  type: string | null;
  filters: FilterParams;
  page: number;
  limit: number;
  sort: string;
  facets: string[];
}) {
  const { q, category, type, filters, page, limit, sort } = params;

  // Build WHERE clause
  const where: any = {
    isActive: true,
    status: 'APPROVED',
    deletedAt: null
  };

  if (category) {
    // Get category and all its children recursively
    const categoryRecord = await prisma.category.findFirst({
      where: {
        OR: [
          { slug: category },
          { id: category }
        ],
        isActive: true,
        deletedAt: null
      }
    });

    if (categoryRecord) {
      // Helper function to get all category IDs including children recursively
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

      const categoryIds = await getAllCategoryIds(categoryRecord.id);
      where.categoryId = { in: categoryIds };
    } else {
      // If category not found, return empty results
      where.categoryId = { in: [] };
    }
  }

  // Apply supplier filter
  if (filters.supplier_ids && filters.supplier_ids.length > 0) {
    // Filter out empty strings and ensure we have valid IDs
    const validSupplierIds = filters.supplier_ids.filter(id => id && id.trim() !== '');
    if (validSupplierIds.length > 0) {
      where.organizationId = { in: validSupplierIds };
    }
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { shortDescription: { contains: q, mode: 'insensitive' } }
    ];
  }

  // Apply filters
  if (filters.color && filters.color.length > 0) {
    where.productAttributes = {
      some: {
        attributeDefinition: { key: 'color' },
        value: { in: filters.color }
      }
    };
  }

  if (filters.material && filters.material.length > 0) {
    where.productAttributes = {
      some: {
        attributeDefinition: { key: 'material' },
        value: { in: filters.material }
      }
    };
  }

  if (filters.price_min !== undefined || filters.price_max !== undefined) {
    where.AND = where.AND || [];
    if (filters.price_min !== undefined) {
      where.AND.push({ minPrice: { gte: filters.price_min } });
    }
    if (filters.price_max !== undefined) {
      where.AND.push({ maxPrice: { lte: filters.price_max } });
    }
  }

  // Apply type-specific filters
  if (type === 'new') {
    // New arrivals: products created in last 30 days
    where.createdAt = {
      gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    };
  } else if (type === 'offers') {
    // Special offers: products with variants that have comparePrice > price
    where.variants = {
      some: {
        isActive: true,
        comparePrice: {
          not: null
        }
      }
    };
  }

  // Parse sort - override with type-specific sort if type is specified
  let effectiveSort = sort;
  if (type === 'featured') {
    effectiveSort = 'rating_desc'; // Featured uses rating-based sort
  } else if (type === 'trending') {
    effectiveSort = 'popularity_desc'; // Trending uses popularity-based sort
  } else if (type === 'new') {
    effectiveSort = 'created_desc'; // New arrivals sorted by creation date
  } else if (type === 'offers') {
    effectiveSort = 'price_asc'; // Special offers sorted by price (lowest first)
  }

  const [sortField, sortDirection] = parseSort(effectiveSort);
  let orderBy: any = {};
  
  // For featured and trending, we need custom sorting after fetching
  const needsCustomSort = type === 'featured' || type === 'trending';
  
  if (!needsCustomSort) {
    if (sortField === 'price') {
      orderBy.minPrice = sortDirection;
    } else if (sortField === 'rating') {
      orderBy.rating = sortDirection;
    } else if (sortField === 'created') {
      orderBy.createdAt = sortDirection;
    } else {
      orderBy.createdAt = 'desc';
    }
  } else {
    // Default order for featured/trending (will be sorted after fetch)
    orderBy.createdAt = 'desc';
  }

  // Fetch products
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: {
          include: {
            productType: true
          }
        },
        brand: true,
        productType: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        },
        variants: {
          where: { isActive: true },
          take: 10, // Limit variants in listing
          include: {
            variantAttributes: {
              include: {
                attributeDefinition: true
              }
            }
          }
        },
        productAttributes: {
          include: {
            attributeDefinition: true
          }
        },
        productStats: true,
        _count: {
          select: {
            variants: true,
            reviews: true,
            orderItems: type === 'trending' ? true : false
          }
        }
      },
      orderBy,
      take: needsCustomSort ? Math.min(limit * 10, 500) : limit, // Fetch more for custom sorting (max 500)
      skip: needsCustomSort ? 0 : (page - 1) * limit
    }),
    needsCustomSort ? Promise.resolve(0) : prisma.product.count({ where }) // Will calculate total after sorting
  ]);

  // Apply custom sorting for featured and trending
  let sortedProducts = products;
  let actualTotal = total;
  
  if (type === 'featured') {
    const scored = products
      .map((product) => {
        const rating = product.productStats?.ratingAvg 
          ? Number(product.productStats.ratingAvg) 
          : product.rating 
          ? Number(product.rating) 
          : 0;
        const reviewCount = product.productStats?.reviewCount || product._count.reviews || 0;
        return {
          product,
          score: rating * 10 + reviewCount * 2
        };
      })
      .sort((a, b) => b.score - a.score);
    actualTotal = scored.length;
    sortedProducts = scored
      .slice((page - 1) * limit, page * limit)
      .map(({ product }) => product);
  } else if (type === 'trending') {
    const scored = products
      .map((product) => {
        const rating = product.productStats?.ratingAvg 
          ? Number(product.productStats.ratingAvg) 
          : product.rating 
          ? Number(product.rating) 
          : 0;
        const orderCount = product._count.orderItems || 0;
        return {
          product,
          score: orderCount * 2 + rating * 10
        };
      })
      .sort((a, b) => b.score - a.score);
    actualTotal = scored.length;
    sortedProducts = scored
      .slice((page - 1) * limit, page * limit)
      .map(({ product }) => product);
  } else if (type === 'offers') {
    // Filter products that actually have discounts (comparePrice > price)
    const discounted = products
      .map((product) => {
        const variant = product.variants.find(v => v.isActive && v.comparePrice);
        if (!variant || !variant.comparePrice) return null;
        const comparePrice = Number(variant.comparePrice);
        const price = Number(variant.price);
        if (comparePrice <= price) return null;
        const discount = ((comparePrice - price) / comparePrice) * 100;
        return { product, discount };
      })
      .filter((item): item is { product: typeof products[0]; discount: number } => item !== null)
      .sort((a, b) => b.discount - a.discount);
    actualTotal = discounted.length;
    sortedProducts = discounted
      .slice((page - 1) * limit, page * limit)
      .map(({ product }) => product);
  } else {
    // Apply pagination for non-custom sorted types
    sortedProducts = products;
  }

  // Transform to match search engine format
  const transformedProducts = await Promise.all(
    sortedProducts.map(async (product) => {
      // Get primary image from unified Image table
      const primaryImage = await prisma.image.findFirst({
        where: {
          targetType: 'product',
          targetId: product.id,
          isPrimary: true
        },
        orderBy: { orderIndex: 'asc' }
      });

      // Get product stats (normalize to snake_case fields for the search index)
      const statsSource = product.productStats;
      const stats = {
        rating_avg: statsSource?.ratingAvg != null
          ? Number(statsSource.ratingAvg)
          : product.rating
          ? Number(product.rating)
          : null,
        rating_count: statsSource?.ratingCount ?? product.reviewCount ?? 0,
        review_count: statsSource?.reviewCount ?? product._count.reviews ?? 0,
      };

      const attributes: Record<string, string[]> = {};
      for (const attr of product.productAttributes) {
        const key = attr.attributeDefinition.key;
        if (!attributes[key]) {
          attributes[key] = [];
        }
        attributes[key].push(attr.value);
      }

      // Calculate in-stock status from variants
      const inStock = product.variants.some(v => {
        const available = (v.stockQuantity - v.reservedQuantity) > 0;
        return available;
      });

      return {
        id: product.id,
        product_id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        short_description: product.shortDescription,
        category: {
          id: product.category.id,
          name: product.category.name,
          slug: product.category.slug,
          product_type: product.category.productType ? {
            key: product.category.productType.key,
            name: product.category.productType.name
          } : null
        },
        product_type: product.productType ? {
          key: product.productType.key,
          name: product.productType.name
        } : null,
        brand: product.brand ? {
          id: product.brand.id,
          name: product.brand.name,
          slug: product.brand.slug
        } : null,
        organization: product.organization ? {
          id: product.organization.id,
          name: product.organization.name,
          slug: product.organization.slug
        } : null,
        attributes,
        variants: product.variants.map(v => {
          const variantAttrs: Record<string, string[]> = {};
          for (const attr of v.variantAttributes) {
            const key = attr.attributeDefinition.key;
            if (!variantAttrs[key]) {
              variantAttrs[key] = [];
            }
            variantAttrs[key].push(attr.value);
          }

          // Calculate stock status (server-side only)
          const stockQuantity = v.stockQuantity ?? 0;
          const reservedQuantity = v.reservedQuantity ?? 0;
          const stockStatus = getVariantStockStatus(
            stockQuantity,
            reservedQuantity
          );

          return {
            id: v.id,
            sku: v.sku,
            name: v.name,
            price: Number(v.price),
            base_price: v.basePrice ? Number(v.basePrice) : Number(v.price),
            compare_price: v.comparePrice ? Number(v.comparePrice) : null,
            currency: v.currency || 'INR',
            attributes: variantAttrs,
            in_stock: (stockQuantity - reservedQuantity) > 0,
            stock_quantity: stockQuantity - reservedQuantity,
            stock_status: stockStatus // Relative stock indicator from server
          };
        }),
        image: primaryImage ? {
          id: primaryImage.id,
          s3_key: primaryImage.s3Key,
          url: primaryImage.url,
          alt_text: primaryImage.altText,
          thumbnail_key: primaryImage.thumbnailKey,
          medium_key: primaryImage.mediumKey
        } : null,
        price_min: Number(product.minPrice),
        price_max: Number(product.maxPrice),
        in_stock: inStock,
        stock_status: getProductStockStatus(
          product.variants.map(v => ({
            stockQuantity: v.stockQuantity ?? 0,
            reservedQuantity: v.reservedQuantity ?? 0,
          }))
        ), // Product-level stock status
        rating_avg: stats.rating_avg ? Number(stats.rating_avg) : null,
        rating_count: stats.rating_count || 0,
        review_count: stats.review_count || 0,
        status: product.status,
        is_active: product.isActive,
        created_at: product.createdAt.toISOString(),
        updated_at: product.updatedAt.toISOString()
      };
    })
  );

  return NextResponse.json({
    products: transformedProducts,
    pagination: {
      page,
      limit,
      total: actualTotal,
      totalPages: Math.ceil(actualTotal / limit)
    },
    facets: {}, // Facets not available in DB fallback
    query: q,
    filters
  });
}

function parseSort(sort: string): [string | null, 'asc' | 'desc'] {
  const parts = sort.split('_');
  if (parts.length !== 2) {
    return [null, 'desc'];
  }

  const [field, direction] = parts;
  const validFields = ['price', 'rating', 'created', 'popularity'];
  const validDirections = ['asc', 'desc'];

  if (!validFields.includes(field) || !validDirections.includes(direction)) {
    return [null, 'desc'];
  }

  return [field, direction as 'asc' | 'desc'];
}

