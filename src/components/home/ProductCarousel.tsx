'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductCard } from './ProductCard';
import { cn } from '@/lib/utils';

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  image?: string | null;
  rating?: number | null;
  reviewCount?: number;
  inStock?: boolean;
  discount?: number;
  featured?: boolean;
}

interface ProductCarouselProps {
  title: string;
  subtitle?: string;
  products: Product[];
  viewAllHref?: string;
  className?: string;
}

export function ProductCarousel({
  title,
  subtitle,
  products,
  viewAllHref,
  className,
}: ProductCarouselProps) {
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const checkScrollButtons = () => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      checkScrollButtons();
      container.addEventListener('scroll', checkScrollButtons);
      window.addEventListener('resize', checkScrollButtons);
      return () => {
        container.removeEventListener('scroll', checkScrollButtons);
        window.removeEventListener('resize', checkScrollButtons);
      };
    }
    checkScrollButtons();
  }, [products.length]);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const scrollAmount = container.clientWidth * 0.9;
    const newPosition =
      direction === 'left'
        ? container.scrollLeft - scrollAmount
        : container.scrollLeft + scrollAmount;
    container.scrollTo({ left: newPosition, behavior: 'smooth' });
  };

  if (products.length === 0) return null;

  return (
    <section className={cn('py-8 sm:py-12', className)}>
      <div className="container mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6 sm:mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.4em] text-gray-400 dark:text-gray-500 font-semibold mb-1">
              Curated Picks
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-1">{title}</h2>
            {subtitle && (
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">{subtitle}</p>
            )}
          </div>
          {viewAllHref && (
            <a
              href={viewAllHref}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 shadow-sm hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800/50 transition-all self-start sm:self-auto"
            >
              View All
              <ChevronRight className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Carousel Container */}
        <div className="relative">
          {/* Scroll Buttons */}
          {canScrollLeft && (
            <Button
              variant="outline"
              size="icon"
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 hidden h-12 w-12 sm:flex rounded-full border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.15)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:scale-105"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
          )}
          {canScrollRight && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 z-20 hidden h-12 w-12 sm:flex rounded-full border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.15)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:scale-105"
              onClick={() => scroll('right')}
              aria-label="Scroll right"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          )}

          {/* Products Grid */}
          <div
            ref={scrollContainerRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth pb-4 sm:pb-6 px-3 sm:px-5 scrollbar-hide snap-x snap-mandatory"
          >
            {products.map((product) => (
              <div
                key={product.id}
                className="flex-shrink-0 w-[170px] sm:w-[210px] md:w-[240px] snap-start"
              >
                <ProductCard 
                  {...product}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Mobile View All */}
        {viewAllHref && (
          <div className="text-center mt-6 sm:hidden">
            <a
              href={viewAllHref}
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
            >
              View All
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

