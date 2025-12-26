'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CategoryCardProps {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  subCategories?: Array<{ id: string; name: string; slug: string }>;
  productCount?: number;
  className?: string;
}

export function CategoryCard({
  id,
  name,
  slug,
  description,
  subCategories = [],
  productCount = 0,
  className,
}: CategoryCardProps) {
  return (
    <Link
      href={`/products?category=${slug}`}
      className={cn(
        'group relative bg-white border-2 border-gray-200 rounded-xl overflow-hidden',
        'hover:border-blue-500 hover:shadow-lg transition-all duration-300',
        'transform hover:-translate-y-1',
        className
      )}
    >
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-blue-700 transition-colors flex-1">
            {name}
          </h3>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-700 group-hover:translate-x-1 transition-all flex-shrink-0 ml-2" />
        </div>

        {description && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{description}</p>
        )}

        {/* Sub Categories */}
        {subCategories.length > 0 && (
          <div className="space-y-1 mb-4">
            {subCategories.slice(0, 3).map((subCat) => (
              <Link
                key={subCat.id}
                href={`/products?category=${subCat.slug}`}
                onClick={(e) => e.stopPropagation()}
                className="block text-xs sm:text-sm text-gray-600 hover:text-blue-700 transition-colors"
              >
                → {subCat.name}
              </Link>
            ))}
            {subCategories.length > 3 && (
              <p className="text-xs text-gray-500">+{subCategories.length - 3} more</p>
            )}
          </div>
        )}

        {/* Product Count */}
        {productCount > 0 && (
          <div className="flex items-center justify-between pt-3 border-t border-gray-200">
            <span className="text-xs text-gray-500">{productCount} products</span>
            <span className="text-xs font-semibold text-blue-700 group-hover:underline">
              Shop Now
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

