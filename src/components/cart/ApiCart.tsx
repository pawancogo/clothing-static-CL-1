'use client';

import { useState, useEffect, useRef } from 'react';
import { ShoppingBag, X, Plus, Minus, Trash2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from 'sonner';
import { getImageUrl } from '@/lib/images';
import { formatPrice } from '@/lib/product-helpers';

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
    price: number;
    comparePrice: number | null;
    stockQuantity: number | null;
    reservedQuantity?: number | null;
    attributes?: Record<string, string>;
  };
}

interface ApiCartProps {
  buttonClassName?: string;
}

export function ApiCart({ buttonClassName = '' }: ApiCartProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const cartPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    loadCart();
    
    // Periodic refresh to keep cart in sync (every 30 seconds)
    const interval = setInterval(() => {
      loadCart();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleCartUpdate = () => {
      // Small delay to ensure API has processed the request
      setTimeout(() => {
        loadCart();
      }, 150);
    };

    const handleStorageUpdate = (e: StorageEvent) => {
      // Only react to cart-related storage events
      if (e.key === 'cartLastUpdated') {
        loadCart();
      }
    };

    const handleItemAdded = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        // Immediately refresh when item is added
        loadCart();
      }
    };

    // Listen to multiple events for maximum compatibility
    window.addEventListener('cartUpdated', handleCartUpdate);
    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('cart:item-added', handleItemAdded);
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('cart:item-added', handleItemAdded);
    };
  }, []);

  const loadCart = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/customer/cart', {
        credentials: 'include',
        cache: 'no-store', // Ensure fresh data
      });

      if (response.ok) {
        const data = await response.json();
        setCartItems(data.items || []);
      } else if (response.status === 401) {
        // Not authenticated - cart is empty
        setCartItems([]);
      } else {
        console.error('Failed to load cart:', response.status);
        // Don't clear cart on error, just log it
      }
    } catch (error) {
      console.error('Error loading cart:', error);
      // Don't clear cart on network error
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeItem(itemId);
      return;
    }

    try {
      const response = await fetch(`/api/customer/cart/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ quantity: newQuantity }),
      });

      if (response.ok) {
        await loadCart();
        window.dispatchEvent(new Event('cartUpdated'));
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to update quantity');
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
      toast.error('Failed to update quantity');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const response = await fetch(`/api/customer/cart/${itemId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        await loadCart();
        window.dispatchEvent(new Event('cartUpdated'));
        toast.success('Item removed from cart');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to remove item');
      }
    } catch (error) {
      console.error('Error removing item:', error);
      toast.error('Failed to remove item');
    }
  };

  const clearAllItems = async () => {
    if (cartItems.length === 0) return;
    
    // Confirm before clearing
    if (!confirm(`Are you sure you want to remove all ${cartItems.length} item(s) from your cart?`)) {
      return;
    }

    try {
      const response = await fetch('/api/customer/cart', {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        await loadCart();
        window.dispatchEvent(new Event('cartUpdated'));
        toast.success('Cart cleared');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to clear cart');
      }
    } catch (error) {
      console.error('Error clearing cart:', error);
      toast.error('Failed to clear cart');
    }
  };

  const getItemImage = (item: CartItem) => {
    const firstImage = item.product.images?.[0];
    if (firstImage?.url) return firstImage.url;
    if (firstImage?.thumbnailKey) return getImageUrl({ s3_key: firstImage.thumbnailKey }, 'thumbnail');
    if (firstImage?.mediumKey) return getImageUrl({ s3_key: firstImage.mediumKey }, 'medium');
    if (firstImage?.s3Key) return getImageUrl({ s3_key: firstImage.s3Key });
    return null;
  };

  const getVariantDisplay = (item: CartItem) => {
    if (item.variant.attributes) {
      return Object.entries(item.variant.attributes)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ');
    }
    return item.variant.name || '';
  };

  const total = cartItems.reduce((sum, item) => sum + (item.variant.price * item.quantity), 0);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleCartOpen = () => {
    const searchInput = document.querySelector('input[type="text"][placeholder*="Search"]') as HTMLInputElement;
    if (searchInput) {
      searchInput.blur();
    }
    setIsOpen(true);
    // Always refresh cart when opening to get latest data
    loadCart();
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isOpen) {
      document.body.dataset.cartOpen = 'true';
    } else {
      delete document.body.dataset.cartOpen;
    }

    return () => {
      delete document.body.dataset.cartOpen;
    };
  }, [isOpen]);

  const cartOverlay = isOpen && mounted
    ? createPortal(
        <>
          <div
            className="fixed inset-0 bg-black/50 z-[1000]"
            onClick={() => setIsOpen(false)}
          />
          <div
            ref={cartPanelRef}
            className="fixed right-0 top-0 h-full w-full sm:w-96 max-w-md bg-white dark:bg-[#060319] shadow-xl flex flex-col z-[1001]"
            tabIndex={-1}
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#060319]">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Shopping Cart</h2>
                {cartItems.length > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
                    {itemCount > 1 && (
                      <span className="ml-1 text-gray-400 dark:text-gray-500">
                        • {itemCount} {itemCount === 1 ? 'unit' : 'units'} total
                      </span>
                    )}
                  </p>
                )}
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-gray-700 dark:text-gray-300"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {loading ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">Loading cart...</div>
              ) : cartItems.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingBag className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-600 dark:text-gray-400 mb-2">Your cart is empty</p>
                  <Link
                    href="/products"
                    onClick={() => setIsOpen(false)}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline"
                  >
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {/* Clear All Button */}
                  {cartItems.length > 0 && (
                    <div className="flex justify-end pb-2 border-b border-gray-200 dark:border-white/10 mb-1.5">
                      <button
                        onClick={clearAllItems}
                        className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:underline flex items-center gap-1 transition-colors"
                        aria-label="Clear all items"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear All ({cartItems.length} {cartItems.length === 1 ? 'item' : 'items'})
                      </button>
                    </div>
                  )}
                  
                  {cartItems.map((item) => {
                    const imageUrl = getItemImage(item);
                    const variantDisplay = getVariantDisplay(item);
                    const itemTotal = item.variant.price * item.quantity;
                    // Pass variant ID in URL for product page to highlight it
                    const productUrl = item.product.slug 
                      ? `/products/${item.product.slug}${item.variant.id ? `?variant=${item.variant.id}` : ''}`
                      : `/products/${item.product.id}${item.variant.id ? `?variant=${item.variant.id}` : ''}`;

                    const handleProductClick = (e: React.MouseEvent) => {
                      // Store cart context in sessionStorage for product page
                      if (typeof window !== 'undefined') {
                        sessionStorage.setItem('cartContext', JSON.stringify({
                          variantId: item.variant.id,
                          quantity: item.quantity,
                          fromCart: true
                        }));
                      }
                      setIsOpen(false);
                    };

                    return (
                      <div 
                        key={item.id} 
                        className="group flex gap-4 pb-1.5 border-b border-gray-200 dark:border-white/10 last:border-b-0 last:pb-0 hover:bg-gray-50/80 dark:hover:bg-white/10 transition-all duration-200 rounded-lg p-2"
                      >
                        {/* Product Image - Clickable */}
                        <Link
                          href={productUrl}
                          onClick={handleProductClick}
                          className="flex-shrink-0"
                        >
                          <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100 dark:bg-white/5 group-hover:ring-2 group-hover:ring-blue-500 dark:group-hover:ring-blue-400 transition-all">
                            {imageUrl ? (
                              <Image
                                src={imageUrl}
                                alt={item.product.name}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform"
                                sizes="80px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <ShoppingBag className="w-8 h-8 text-gray-300" />
                              </div>
                            )}
                            {/* Cart Badge */}
                            {item.quantity > 1 && (
                              <div className="absolute top-1 right-1 bg-blue-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                {item.quantity}
                              </div>
                            )}
                          </div>
                        </Link>

                        {/* Product Info - Clickable Area */}
                        <div className="flex-1 min-w-0">
                          <Link
                            href={productUrl}
                            onClick={handleProductClick}
                            className="block group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                          >
                            <h3 className="font-semibold text-sm line-clamp-2 text-gray-900 dark:text-white">
                              {item.product.name}
                            </h3>
                          </Link>
                          
                          {/* Variant Info */}
                          {variantDisplay && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {variantDisplay}
                            </p>
                          )}

                          {/* Price */}
                          <div className="mt-2">
                            {item.variant.comparePrice && item.variant.comparePrice > item.variant.price ? (
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {formatPrice(item.variant.price)}
                                </span>
                                <span className="text-xs text-gray-500 dark:text-gray-400 line-through">
                                  {formatPrice(item.variant.comparePrice)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                {formatPrice(item.variant.price)}
                              </span>
                            )}
                          </div>

                          {/* Quantity Controls */}
                          <div className="flex items-center gap-3 mt-3" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center border border-gray-300 dark:border-white/20 rounded-md">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, item.quantity - 1);
                                }}
                                className="p-1.5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-700 dark:text-gray-300"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="px-3 py-1 text-sm font-medium min-w-[2rem] text-center text-gray-900 dark:text-white">
                                {item.quantity}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, item.quantity + 1);
                                }}
                                disabled={item.variant.stockQuantity !== null && item.quantity >= item.variant.stockQuantity}
                                className="p-1.5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeItem(item.id);
                              }}
                              className="ml-auto p-1.5 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Item Total */}
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                            Total: <span className="font-semibold text-gray-900 dark:text-white">{formatPrice(itemTotal)}</span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 space-y-4">
                <div className="flex justify-between items-center text-lg font-bold text-gray-900 dark:text-white">
                  <span>Total:</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div className="flex gap-2">
                  <Link
                    href="/customer/cart"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-white/20 rounded-md text-center font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-900 dark:text-white"
                  >
                    View Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-md text-center font-medium hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </div>
        </>,
        document.body
      )
    : null;

  return (
    <>
      <button
        onClick={handleCartOpen}
        data-close-user-menu
        data-cart-button
        className={`relative inline-flex items-center gap-2 h-10 px-3 sm:px-4 py-2 text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15 rounded-lg transition-all duration-200 ${buttonClassName}`}
        aria-label="Shopping cart"
      >
        <ShoppingBag className="h-5 w-5" />
        <span className="hidden sm:inline">Cart</span>
        {itemCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full min-w-[1.25rem] h-5 px-1 flex items-center justify-center font-semibold">
            {itemCount > 99 ? '99+' : itemCount}
          </span>
        )}
      </button>

      {cartOverlay}
    </>
  );
}

