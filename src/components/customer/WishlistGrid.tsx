'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PaginationSimple } from '@/components/ui/pagination-simple';
import { PAGINATION, LIST_SPACING, EMPTY_STATE } from '@/lib/list-constants';

interface WishlistItem {
  id: string;
  product: {
    id: string;
    name: string;
    slug: string;
    images: Array<{ url: string }>;
    variants: Array<{
      id: string;
      price: any;
      comparePrice: any;
    }>;
  };
}

interface WishlistGridProps {
  items: WishlistItem[];
}

function WishlistGrid({ items: initialItems }: WishlistGridProps) {
  const [items, setItems] = useState(initialItems);
  const [currentPage, setCurrentPage] = useState(1);
  
  const usePagination = items.length >= PAGINATION.USE_PAGINATION_THRESHOLD;
  const totalPages = usePagination ? Math.ceil(items.length / PAGINATION.ITEMS_PER_PAGE) : 1;
  
  useEffect(() => {
    setCurrentPage(1);
  }, [items.length]);
  
  const startIndex = (currentPage - 1) * PAGINATION.ITEMS_PER_PAGE;
  const endIndex = startIndex + PAGINATION.ITEMS_PER_PAGE;
  const displayedItems = usePagination ? items.slice(startIndex, endIndex) : items;

  const handleRemove = async (itemId: string) => {
    try {
      const response = await fetch(`/api/customer/wishlist/${itemId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setItems(items.filter((item) => item.id !== itemId));
        toast.success('Removed from wishlist');
      } else {
        toast.error('Failed to remove item');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleAddToCart = async (productId: string, variantId: string) => {
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ productId, variantId, quantity: 1 }),
      });

      if (response.ok) {
        toast.success('Added to cart');
      } else {
        toast.error('Failed to add to cart');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  if (items.length === 0) {
    return (
      <div className={EMPTY_STATE.CONTAINER}>
        <Heart className={EMPTY_STATE.ICON} />
        <h3 className={EMPTY_STATE.TITLE}>Your wishlist is empty</h3>
        <p className={EMPTY_STATE.DESCRIPTION}>
          Start adding items you love to your wishlist
        </p>
        <Link
          href="/products"
          className={EMPTY_STATE.BUTTON}
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className={LIST_SPACING.SECTION_GAP}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {displayedItems.map((item) => {
        const variant = item.product.variants[0];
        const price = variant ? parseFloat(variant.price.toString()) : 0;
        const comparePrice = variant?.comparePrice ? parseFloat(variant.comparePrice.toString()) : null;

        return (
          <div key={item.id} className="group relative bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 overflow-hidden hover:shadow-xl hover:border-purple-300 dark:hover:border-purple-500 transition-all duration-300">
            <Link href={`/products/${item.product.id}`} className="block relative overflow-hidden">
              {item.product.images[0] && (
                <div className="relative overflow-hidden">
                  <img
                    src={item.product.images[0].url}
                    alt={item.product.name}
                    className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
              )}
            </Link>
            <div className="p-4">
              <Link href={`/products/${item.product.id}`} className="block cursor-pointer">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 hover:text-purple-600 dark:hover:text-purple-400 transition-colors duration-200">
                  {item.product.name}
                </h3>
              </Link>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg font-bold text-gray-900 dark:text-white">
                  ₹{price.toLocaleString('en-IN')}
                </span>
                {comparePrice && comparePrice > price && (
                  <span className="text-sm text-gray-500 dark:text-gray-400 line-through">
                    ₹{comparePrice.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {variant && (
                  <button
                    onClick={() => handleAddToCart(item.product.id, variant.id)}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all duration-200"
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Add to Cart
                  </button>
                )}
                <button
                  onClick={() => handleRemove(item.id)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-white/5 border border-gray-300 dark:border-white/20 rounded-lg hover:bg-gray-50 dark:hover:bg-white/10 hover:border-red-300 dark:hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-all duration-200"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
      </div>
      
      {/* Pagination */}
      {usePagination && totalPages > 1 && (
          <PaginationSimple
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={items.length}
            itemsPerPage={PAGINATION.ITEMS_PER_PAGE}
            onPageChange={(page) => {
              setCurrentPage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
      )}
    </div>
  );
}

export default WishlistGrid;
