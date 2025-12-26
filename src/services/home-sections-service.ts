import { prisma } from '@/lib/db/prisma';

type HeroSlideRecord = {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  imageUrl: string;
  linkUrl: string | null;
  buttonText: string | null;
  order: number;
  overlay: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const DEFAULT_HERO_SLIDES = [
  {
    id: 'hero-1',
    title: 'Discover Authentic',
    subtitle: 'Indian Clothing',
    description:
      'Traditional elegance meets modern style. Premium quality clothing for every occasion.',
    image: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=1920&h=1080&fit=crop',
    link: '/products',
    buttonText: 'Shop Now',
    overlay: true,
  },
  {
    id: 'hero-2',
    title: 'New Arrivals',
    subtitle: 'Latest Fashion Trends',
    description: 'Explore our newest collection of trendy and stylish clothing.',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&h=1080&fit=crop',
    link: '/products?sort=created_desc',
    buttonText: 'Explore Now',
    overlay: true,
  },
  {
    id: 'hero-3',
    title: 'Special Offers',
    subtitle: 'Limited Time Deals',
    description: "Don't miss out on our exclusive discounts and special offers.",
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1920&h=1080&fit=crop',
    link: '/products?sort=price_asc',
    buttonText: 'Shop Deals',
    overlay: true,
  },
];

/**
 * Default hero slides for the landing carousel - now fetched from DB if present.
 */
export async function getHeroSlides() {
  const slides = await prisma.heroSlide.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });

  if (!slides || !slides.length) {
    return DEFAULT_HERO_SLIDES;
  }

  return slides.map((slide: HeroSlideRecord) => ({
    id: slide.id,
    title: slide.title,
    subtitle: slide.subtitle || undefined,
    description: slide.description || undefined,
    image: slide.imageUrl,
    link: slide.linkUrl || undefined,
    buttonText: slide.buttonText || undefined,
    overlay: slide.overlay,
  }));
}

/**
 * Fetch product images for a set of product IDs.
 */
async function getProductImages(productIds: string[]) {
  if (productIds.length === 0) {
    return new Map();
  }

  const allImages = await prisma.image.findMany({
    where: {
      targetType: 'product',
      targetId: { in: productIds },
    },
    orderBy: [
      { isPrimary: 'desc' },
      { orderIndex: 'asc' },
      { createdAt: 'asc' },
    ],
  });

  const imageMap = new Map<string, (typeof allImages)[number]>();

  for (const img of allImages) {
    if (!imageMap.has(img.targetId)) {
      imageMap.set(img.targetId, img);
    } else {
      const existing = imageMap.get(img.targetId)!;
      if (img.isPrimary && !existing.isPrimary) {
        imageMap.set(img.targetId, img);
      }
    }
  }

  return imageMap;
}

/**
 * Featured products – currently driven by rating + review volume.
 */
export async function getFeaturedProducts(limit: number = 8) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      status: 'APPROVED',
    },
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
      variants: {
        where: { isActive: true },
        take: 1,
        orderBy: { price: 'asc' },
        select: {
          id: true,
          price: true,
          comparePrice: true,
          stockQuantity: true,
        },
      },
      productStats: {
        select: {
          ratingAvg: true,
          ratingCount: true,
          reviewCount: true,
        },
      },
      _count: {
        select: {
          reviews: true,
          variants: true,
        },
      },
    },
    orderBy: [
      { updatedAt: 'desc' },
      { createdAt: 'desc' },
    ],
    take: limit * 2,
  });

  const productIds = products.map((p) => p.id);
  const imageMap = await getProductImages(productIds);

  const sortedProducts = products
    .map((product) => ({
      product,
      score:
        (product.productStats?.ratingAvg ? Number(product.productStats.ratingAvg) : 0) * 10 +
        (product._count.reviews || 0) * 2,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product }) => product);

  return sortedProducts.map((product) => {
    const minVariant = product.variants[0];
    const image = imageMap.get(product.id);

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      brand: product.brand,
      price: minVariant ? Number(minVariant.price) : 0,
      compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
      image: image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null),
      rating: product.productStats?.ratingAvg
        ? Number(product.productStats.ratingAvg)
        : product.rating
        ? Number(product.rating)
        : null,
      reviewCount: product.productStats?.reviewCount || product._count.reviews || 0,
      inStock: (minVariant?.stockQuantity || 0) > 0,
      featured: true,
    };
  });
}

/**
 * Top categories – slices highest product-count parents in the clothing tree.
 */
export async function getTopCategories(limit: number = 6) {
  const clothingProductType = await prisma.productType.findFirst({
    where: { key: 'clothing' },
  });

  if (!clothingProductType) {
    return [];
  }

  const categories = await prisma.category.findMany({
    where: {
      productTypeId: clothingProductType.id,
      parentId: null,
      isActive: true,
      deletedAt: null,
    },
    include: {
      _count: {
        select: {
          products: {
            where: {
              isActive: true,
              deletedAt: null,
            },
          },
        },
      },
      children: {
        where: {
          isActive: true,
          deletedAt: null,
        },
        take: 3,
        orderBy: { order: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: [
      { order: 'asc' },
      { name: 'asc' },
    ],
    take: limit,
  });

  return categories
    .filter((cat) => cat._count.products > 0)
    .sort((a, b) => b._count.products - a._count.products)
    .slice(0, limit)
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      subCategories: category.children,
      productCount: category._count.products,
    }));
}

/**
 * Trending products – based on order count and rating.
 */
export async function getTrendingProducts(limit: number = 8) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      status: 'APPROVED',
    },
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
      variants: {
        where: { isActive: true },
        take: 1,
        orderBy: { price: 'asc' },
        select: {
          id: true,
          price: true,
          comparePrice: true,
          stockQuantity: true,
        },
      },
      productStats: {
        select: {
          ratingAvg: true,
          ratingCount: true,
          reviewCount: true,
        },
      },
      _count: {
        select: {
          orderItems: true,
          reviews: true,
        },
      },
    },
    orderBy: [
      { updatedAt: 'desc' },
      { createdAt: 'desc' },
    ],
    take: limit * 2,
  });

  const productIds = products.map((p) => p.id);
  const imageMap = await getProductImages(productIds);

  const sortedProducts = products
    .map((product) => ({
      product,
      score:
        (product._count.orderItems || 0) * 2 +
        (product.productStats?.ratingAvg ? Number(product.productStats.ratingAvg) : 0) * 10,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product }) => product);

  return sortedProducts.map((product) => {
    const minVariant = product.variants[0];
    const image = imageMap.get(product.id);

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      brand: product.brand,
      price: minVariant ? Number(minVariant.price) : 0,
      compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
      image: image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null),
      rating: product.productStats?.ratingAvg
        ? Number(product.productStats.ratingAvg)
        : product.rating
        ? Number(product.rating)
        : null,
      reviewCount: product.productStats?.reviewCount || product._count.reviews || 0,
      inStock: (minVariant?.stockQuantity || 0) > 0,
      orderCount: product._count.orderItems || 0,
    };
  });
}

/**
 * New arrivals – approved products created within the last 30 days.
 */
export async function getNewArrivals(limit: number = 8) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      status: 'APPROVED',
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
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
      variants: {
        where: { isActive: true },
        take: 1,
        orderBy: { price: 'asc' },
        select: {
          id: true,
          price: true,
          comparePrice: true,
          stockQuantity: true,
        },
      },
      productStats: {
        select: {
          ratingAvg: true,
          ratingCount: true,
          reviewCount: true,
        },
      },
      _count: {
        select: {
          reviews: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });

  const productIds = products.map((p) => p.id);
  const imageMap = await getProductImages(productIds);

  return products.map((product) => {
    const minVariant = product.variants[0];
    const image = imageMap.get(product.id);

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      brand: product.brand,
      price: minVariant ? Number(minVariant.price) : 0,
      compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
      image: image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null),
      rating: product.productStats?.ratingAvg
        ? Number(product.productStats.ratingAvg)
        : product.rating
        ? Number(product.rating)
        : null,
      reviewCount: product.productStats?.reviewCount || product._count.reviews || 0,
      inStock: (minVariant?.stockQuantity || 0) > 0,
      createdAt: product.createdAt,
    };
  });
}

/**
 * Special offers – highest discount first (comparePrice vs price).
 */
export async function getSpecialOffers(limit: number = 8) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      status: 'APPROVED',
      variants: {
        some: {
          isActive: true,
          comparePrice: {
            not: null,
          },
        },
      },
    },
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
      variants: {
        where: {
          isActive: true,
          comparePrice: {
            not: null,
          },
        },
        orderBy: { price: 'asc' },
        take: 1,
        select: {
          id: true,
          price: true,
          comparePrice: true,
          stockQuantity: true,
        },
      },
      productStats: {
        select: {
          ratingAvg: true,
          ratingCount: true,
          reviewCount: true,
        },
      },
      _count: {
        select: {
          reviews: true,
        },
      },
    },
    take: limit * 2,
  });

  const productIds = products.map((p) => p.id);
  const imageMap = await getProductImages(productIds);

  const productsWithDiscount = products
    .map((product) => {
      const variant = product.variants[0];
      if (!variant || !variant.comparePrice) return null;

      const comparePrice = Number(variant.comparePrice);
      const price = Number(variant.price);
      if (comparePrice <= price) return null;

      const discount = ((comparePrice - price) / comparePrice) * 100;

      return {
        product,
        discount,
      };
    })
    .filter((item): item is { product: (typeof products)[number]; discount: number } => item !== null)
    .sort((a, b) => b.discount - a.discount)
    .slice(0, limit);

  return productsWithDiscount.map(({ product, discount }) => {
    const variant = product.variants[0];
    const image = imageMap.get(product.id);

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      brand: product.brand,
      price: variant ? Number(variant.price) : 0,
      compareAtPrice: variant?.comparePrice ? Number(variant.comparePrice) : null,
      discount: Math.round(discount),
      image: image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null),
      rating: product.productStats?.ratingAvg
        ? Number(product.productStats.ratingAvg)
        : product.rating
        ? Number(product.rating)
        : null,
      reviewCount: product.productStats?.reviewCount || product._count.reviews || 0,
      inStock: (variant?.stockQuantity || 0) > 0,
    };
  });
}

