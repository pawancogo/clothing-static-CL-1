'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { StockStatus } from '@/components/ui/stock-status';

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
  stock_status?: {
    status: 'in_stock' | 'low_stock' | 'only_x_left' | 'out_of_stock';
    message: string;
    availableQuantity?: number;
  };
  category?: {
    name: string;
    slug: string;
  };
  brand?: {
    name: string;
  } | null;
}

interface ProductListProps {
  products: Product[];
  loading?: boolean;
}

export function ProductList({ products, loading = false }: ProductListProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse flex gap-4 p-4 border rounded-lg">
            <div className="w-32 h-32 bg-gray-200 rounded" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
              <div className="h-6 bg-gray-200 rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No products found</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {products.map((product) => (
        <ProductListItem key={product.id} product={product} />
      ))}
    </div>
  );
}

function ProductListItem({ product }: { product: Product }) {
  const [imageError, setImageError] = useState(false);

  const imageUrl = product.image?.url ||
    (product.image?.s3_key ? `/api/images/${product.image.s3_key}` : null) ||
    (product.image?.medium_key ? `/api/images/${product.image.medium_key}` : null) ||
    (product.image?.thumbnail_key ? `/api/images/${product.image.thumbnail_key}` : null);

  const discountPercent = product.compare_price && product.compare_price > product.price_min
    ? Math.round(((product.compare_price - product.price_min) / product.compare_price) * 100)
    : 0;

  const priceDisplay = product.price_min === product.price_max
    ? `₹${product.price_min.toLocaleString('en-IN')}`
    : `₹${product.price_min.toLocaleString('en-IN')} - ₹${product.price_max.toLocaleString('en-IN')}`;

  const ratingDisplay = product.rating && product.rating.average
    ? product.rating.average.toFixed(1)
    : null;

  return (
    <div className="group flex flex-col sm:flex-row gap-3 sm:gap-4 p-3 sm:p-4 border border-gray-200 rounded-lg bg-white hover:border-blue-300 hover:shadow-md transition-all duration-200">
      {/* Image Section */}
      <div className="relative w-full sm:w-32 md:w-40 lg:w-44 flex-shrink-0 aspect-square sm:aspect-[3/4] overflow-hidden bg-gray-100 rounded-md">
        {imageUrl && !imageError ? (
          <Link 
            href={`/products/${product.id}`} 
            className="block h-full w-full"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              src={imageUrl}
              alt={product.image?.alt_text || product.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, 240px"
              onError={() => setImageError(true)}
            />
          </Link>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-100">
            <ShoppingBag className="h-12 w-12 text-gray-300" />
          </div>
        )}

        {/* Discount Badge */}
        {discountPercent > 0 && (
          <div className="absolute left-2 top-2 z-10 rounded bg-red-500 px-2 py-1 text-xs font-bold text-white">
            {discountPercent}% OFF
          </div>
        )}

        {/* Rating overlay */}
        {ratingDisplay && product.rating && product.rating.count > 0 && (
          <div className="absolute top-2 right-2 z-10 bg-white/90 backdrop-blur-sm rounded-md px-1.5 py-0.5 flex items-center gap-1 shadow-md">
            <svg
              className="w-3 h-3 text-yellow-400 fill-current"
              viewBox="0 0 20 20"
            >
              <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
            </svg>
            <span className="text-xs font-semibold text-gray-700">
              {ratingDisplay}
            </span>
          </div>
        )}
      </div>

      {/* Product Info Section */}
      <div className="flex-1 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="space-y-1.5">
          {/* Brand */}
          {product.brand?.name && (
            <p className="text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wide">
              {product.brand.name}
            </p>
          )}

          {/* Product Name */}
          <Link 
            href={`/products/${product.id}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <h3 className="text-sm sm:text-base font-semibold text-gray-900 transition-colors hover:text-blue-600 line-clamp-2">
              {product.name}
            </h3>
          </Link>

          {/* Description */}
          {(product.short_description || product.description) && (
            <p className="text-xs text-gray-600 line-clamp-2 hidden sm:block">
              {product.short_description || product.description}
            </p>
          )}

          {/* Rating */}
          {ratingDisplay && product.rating && product.rating.count > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <div className="flex items-center gap-0.5">
                <svg
                  className="w-3 h-3 text-yellow-400 fill-current"
                  viewBox="0 0 20 20"
                >
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                </svg>
                <span className="font-semibold text-gray-900 text-xs">{ratingDisplay}</span>
              </div>
              <span className="text-gray-500 text-xs">({product.rating.count})</span>
            </div>
          )}

          {/* Stock Status */}
          {product.stock_status && (
          <div className="flex items-center gap-2">
              <StockStatus stockStatus={product.stock_status} size="sm" />
            </div>
          )}
        </div>

        {/* Price and Action Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 pt-2 sm:pt-3 border-t border-gray-100">
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg sm:text-xl font-bold text-gray-900">
                ₹{product.price_min.toLocaleString('en-IN')}
              </span>
              {product.compare_price && product.compare_price > product.price_min && (
                <>
                  <span className="text-xs text-gray-500 line-through">
                    ₹{product.compare_price.toLocaleString('en-IN')}
                  </span>
                  {discountPercent > 0 && (
                    <span className="text-xs font-semibold text-green-600">
                      {discountPercent}% off
                    </span>
                  )}
                </>
              )}
            </div>
            {product.price_min !== product.price_max && (
              <p className="text-[10px] text-gray-500">
                Range: ₹{product.price_min.toLocaleString('en-IN')} - ₹{product.price_max.toLocaleString('en-IN')}
              </p>
            )}
          </div>

          {/* Add to Cart Button */}
          <Link
            href={`/products/${product.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-md bg-primary hover:bg-primary/90 px-4 py-2 text-xs sm:text-sm font-semibold text-primary-foreground transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add to Cart
          </Link>
        </div>
      </div>
    </div>
  );
}

