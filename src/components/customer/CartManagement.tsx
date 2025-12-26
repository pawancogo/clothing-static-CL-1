'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { PaginationSimple } from '@/components/ui/pagination-simple';
import { getUnifiedListItemHover } from '@/lib/ui-hover-effects';
import { PAGINATION, LIST_SPACING, EMPTY_STATE } from '@/lib/list-constants';

interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    images: Array<{ 
      url?: string | null;
      s3Key?: string | null;
      thumbnailKey?: string | null;
      mediumKey?: string | null;
    }>;
  };
  variant: {
    id: string;
    name: string | null;
    price: any;
    comparePrice: any;
    stockQuantity: number | null;
    reservedQuantity?: number | null;
  };
}

interface CartManagementProps {
  initialCartItems: CartItem[];
  hasDefaultAddress: boolean;
}

export function CartManagement({ initialCartItems, hasDefaultAddress }: CartManagementProps) {
  const router = useRouter();
  const [cartItems, setCartItems] = useState(initialCartItems);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  
  const totalPages = Math.ceil(cartItems.length / PAGINATION.ITEMS_PER_PAGE);
  const usePagination = cartItems.length >= PAGINATION.USE_PAGINATION_THRESHOLD;
  
  // Calculate displayed items based on pagination or load more
  const startIndex = usePagination 
    ? (currentPage - 1) * PAGINATION.ITEMS_PER_PAGE 
    : 0;
  const endIndex = usePagination
    ? currentPage * PAGINATION.ITEMS_PER_PAGE
    : currentPage * PAGINATION.ITEMS_PER_PAGE;
  
  const displayedItems = cartItems.slice(startIndex, endIndex);
  const hasMoreItems = !usePagination && cartItems.length > endIndex;
  const remainingItems = cartItems.length - endIndex;

  // Listen for cart updates and refresh from server
  useEffect(() => {
    const handleCartUpdate = async () => {
      try {
        const response = await fetch('/api/customer/cart', {
          method: 'GET',
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          const newItems = data.items || [];
          setCartItems(newItems);
          // Reset to first page if current page is out of bounds
          const newTotalPages = Math.ceil(newItems.length / PAGINATION.ITEMS_PER_PAGE);
          if (currentPage > newTotalPages && newTotalPages > 0) {
            setCurrentPage(1);
          }
        }
      } catch (error) {
        console.error('Failed to refresh cart:', error);
      }
    };

    window.addEventListener('cartUpdated', handleCartUpdate);
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, [currentPage]);

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    
    try {
      const response = await fetch(`/api/customer/cart/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ quantity: newQuantity }),
      });

      if (response.ok) {
        const updated = await response.json();
        setCartItems(cartItems.map(item => 
          item.id === itemId ? { ...item, quantity: updated.quantity } : item
        ));
      } else {
        toast.error('Failed to update quantity');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const response = await fetch(`/api/customer/cart/${itemId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        const newCartItems = cartItems.filter(item => item.id !== itemId);
        setCartItems(newCartItems);
        // Reset to first page if current page is out of bounds after removal
        const newTotalPages = Math.ceil(newCartItems.length / PAGINATION.ITEMS_PER_PAGE);
        if (currentPage > newTotalPages && newTotalPages > 0) {
          setCurrentPage(1);
        }
        toast.success('Item removed from cart');
      } else {
        toast.error('Failed to remove item');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleCheckout = () => {
    if (!hasDefaultAddress) {
      toast.error('Please add a shipping address first');
      router.push('/customer/addresses');
      return;
    }
    router.push('/customer/checkout');
  };

  const subtotal = cartItems.reduce((sum, item) => {
    return sum + (parseFloat(item.variant.price.toString()) * item.quantity);
  }, 0);

  // Total quantity across all cart items
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const shipping = subtotal > 1000 ? 0 : 50; // Free shipping over ₹1000
  const tax = subtotal * 0.18; // 18% GST
  const total = subtotal + shipping + tax;

  if (cartItems.length === 0) {
    return (
      <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-12 text-center">
        <ShoppingCart className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
        <h3 className="mt-4 text-sm font-medium text-gray-900 dark:text-white">Your cart is empty</h3>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Start adding items to your cart
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 transition-all duration-200"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const loadMoreItems = () => {
    setCurrentPage(prev => prev + 1);
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of cart items
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Cart Items */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 divide-y divide-gray-200 dark:divide-white/10">
          {displayedItems.map((item) => {
            const price = parseFloat(item.variant.price.toString());
            const comparePrice = item.variant.comparePrice 
              ? parseFloat(item.variant.comparePrice.toString()) 
              : null;
            const itemTotal = price * item.quantity;

            // Get image URL
            const firstImage = item.product.images?.[0];
            const imageUrl = firstImage?.url || 
              (firstImage?.s3Key ? `/api/images/${firstImage.s3Key}` : null) ||
              (firstImage?.mediumKey ? `/api/images/${firstImage.mediumKey}` : null) ||
              (firstImage?.thumbnailKey ? `/api/images/${firstImage.thumbnailKey}` : null);
            
            // Get available stock
            const stockQuantity = item.variant.stockQuantity ?? 0;
            const reservedQuantity = item.variant.reservedQuantity ?? 0;
            const availableStock = stockQuantity - reservedQuantity;
            
            // Product URL
            const productUrl = item.product.slug 
              ? `/products/${item.product.slug}`
              : `/products/${item.product.id}`;

            const hoverClasses = getUnifiedListItemHover();
            return (
              <div key={item.id} className={hoverClasses.container}>
                <div className="flex gap-4">
                  <Link href={productUrl} className="flex-shrink-0 group/image">
                    <div className={`relative w-24 h-24 bg-gray-100 dark:bg-white/5 rounded-lg overflow-hidden ${hoverClasses.imageContainer}`}>
                      {imageUrl ? (
                        <Image
                          src={imageUrl.startsWith('http') || imageUrl.startsWith('/')
                            ? imageUrl
                            : `/api/images/${imageUrl}`}
                        alt={item.product.name}
                          fill
                          className={hoverClasses.image}
                          sizes="96px"
                          onError={(e) => {
                            // Fallback to placeholder if image fails
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <ShoppingCart className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={productUrl} className="block group/title">
                      <h3 className={`text-lg font-semibold ${hoverClasses.textHover}`}>
                        {item.product.name}
                      </h3>
                    </Link>
                    {item.variant?.name && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.variant.name}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`text-lg font-bold ${hoverClasses.textHover}`}>
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      {comparePrice && comparePrice > price && (
                        <span className="text-sm text-gray-500 dark:text-gray-500 line-through">
                          ₹{comparePrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    {availableStock > 0 && availableStock < 10 && (
                      <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                        Only {availableStock} left in stock
                      </p>
                    )}
                    {availableStock === 0 && stockQuantity === 0 && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">Out of stock</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-4">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-all duration-200 hover:scale-110"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="p-1 rounded border border-gray-300 dark:border-white/20 hover:bg-purple-50 dark:hover:bg-purple-500/20 hover:border-purple-300 dark:hover:border-purple-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-12 text-center font-medium text-gray-900 dark:text-white">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={stockQuantity !== null && item.quantity >= availableStock}
                        className="p-1 rounded border border-gray-300 dark:border-white/20 hover:bg-purple-50 dark:hover:bg-purple-500/20 hover:border-purple-300 dark:hover:border-purple-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <p className={`text-lg font-bold ${getUnifiedListItemHover().textHover}`}>
                      ₹{itemTotal.toLocaleString('en-IN')}
                    </p>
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
            totalItems={cartItems.length}
            itemsPerPage={PAGINATION.ITEMS_PER_PAGE}
            onPageChange={(page) => {
              goToPage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* Load More (for carts with 10-15 items) */}
        {!usePagination && hasMoreItems && (
          <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Showing {endIndex} of {cartItems.length} items
            </p>
            <button
              onClick={loadMoreItems}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Load More ({remainingItems} remaining)
            </button>
          </div>
        )}

        {!usePagination && !hasMoreItems && cartItems.length > PAGINATION.ITEMS_PER_PAGE && (
          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700 text-center">
            <p className="text-sm text-green-700 dark:text-green-300">
              ✓ Showing all {cartItems.length} items
            </p>
          </div>
        )}

        <Link
          href="/products"
          className="inline-flex items-center text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-all duration-200"
        >
          <ArrowRight className="h-4 w-4 mr-1 rotate-180" />
          Continue Shopping
        </Link>
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-6 sticky top-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Order Summary</h2>
            {cartItems.length > 0 && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
                {totalQuantity > 0 && (
                  <span className="ml-1 text-gray-400 dark:text-gray-500">
                    • {totalQuantity} {totalQuantity === 1 ? 'unit' : 'units'} total
                  </span>
                )}
              </p>
            )}
          </div>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
              <span className="font-medium text-gray-900 dark:text-white">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Shipping</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {shipping === 0 ? 'Free' : `₹${shipping.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Tax (GST)</span>
              <span className="font-medium text-gray-900 dark:text-white">₹{tax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            {subtotal < 1000 && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Add ₹{(1000 - subtotal).toLocaleString('en-IN', { maximumFractionDigits: 0 })} more for free shipping
              </p>
            )}
            <div className="border-t border-gray-200 dark:border-white/10 pt-3 flex justify-between">
              <span className="text-lg font-semibold text-gray-900 dark:text-white">Total</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">
                ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {!hasDefaultAddress && (
            <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-yellow-800 dark:text-yellow-300">
                <MapPin className="h-4 w-4" />
                <span>Add a shipping address to checkout</span>
              </div>
            </div>
          )}

          <button
            onClick={handleCheckout}
            disabled={isLoading || cartItems.length === 0}
            className="w-full inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Proceed to Checkout
            <ArrowRight className="h-4 w-4 ml-2" />
          </button>

          <p className="mt-4 text-xs text-center text-gray-500 dark:text-gray-400">
            Secure checkout with multiple payment options
          </p>
        </div>
      </div>
    </div>
  );
}

