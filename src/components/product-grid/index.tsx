'use client';

import { ProductCard } from '../product-card';
import { ProductGridSkeleton } from '../product-card-skeleton';

interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  short_description?: string;
  image?: {
    s3_key: string;
    url?: string;
    alt_text?: string;
    thumbnail_key?: string;
    medium_key?: string;
  } | null;
  price_min: number;
  price_max: number;
  currency?: string;
  compare_price?: number | null;
  rating?: {
    average: number | null;
    count: number;
  };
  in_stock: boolean;
  category?: {
    name: string;
    slug: string;
  };
  brand?: {
    name: string;
  } | null;
}

interface ProductGridProps {
  products: Product[];
  columns?: 2 | 3 | 4 | 5 | 6;
  loading?: boolean;
}

export function ProductGrid({ 
  products, 
  columns = 4,
  loading = false 
}: ProductGridProps) {
  const gridCols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
    5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
    6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
  };

  if (loading) {
    return <ProductGridSkeleton count={columns * 2} />;
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No products found</p>
      </div>
    );
  }

  return (
    <div className={`grid ${gridCols[columns]} gap-3 sm:gap-4`}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
        />
      ))}
    </div>
  );
}

export default ProductGrid;
