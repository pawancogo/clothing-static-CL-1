'use client';

import { useState, useEffect, useRef, ReactNode, useMemo } from 'react';
import { ShoppingBag } from 'lucide-react';
import { createPortal } from 'react-dom';
import { cartService, type CartItem } from '@/services/cart-service';
import { promotionService } from '@/services/promotion-service';
import { useSiteData } from '@/contexts/site-data-context';

// Re-export CartItem for backward compatibility
export type { CartItem };

export interface CartProps {
  /**
   * Optional Link component for navigation
   */
  LinkComponent?: React.ComponentType<{ href: string; className?: string; onClick?: () => void; children: ReactNode }>;
  /**
   * Optional Image component (e.g., Next.js Image)
   * If not provided, uses regular img tag
   */
  ImageComponent?: React.ComponentType<{ src: string; alt: string; fill?: boolean; className?: string }>;
  /**
   * Function to generate product URL from cart item
   */
  getProductUrl?: (item: CartItem) => string;
  /**
   * Checkout URL
   */
  checkoutUrl?: string;
  /**
   * Custom storage key (default: 'cart')
   */
  storageKey?: string;
  /**
   * Currency symbol (default: '₹')
   */
  currencySymbol?: string;
  /**
   * Optional className for the cart button
   */
  buttonClassName?: string;
}

export function Cart({
  LinkComponent,
  ImageComponent,
  getProductUrl = (item) => `/products/${item.slug || item.id}`,
  checkoutUrl = '/checkout',
  storageKey = 'cart',
  currencySymbol = '₹',
  buttonClassName = '',
}: CartProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const cartPanelRef = useRef<HTMLDivElement>(null);
  
  const { data: siteData } = useSiteData();
  const promotions = (siteData as any)?.promotions || [];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const loadCart = () => {
      const cartData = cartService.getCart(storageKey);
      setCart(cartData);
    };

    loadCart();
    window.addEventListener('storage', loadCart);
    window.addEventListener('cartUpdated', loadCart);

    return () => {
      window.removeEventListener('storage', loadCart);
      window.removeEventListener('cartUpdated', loadCart);
    };
  }, [storageKey]);

  // Blur search input when cart opens and keep it blurred
  useEffect(() => {
    if (isOpen) {
      // Blur search input immediately
      const searchInput = document.querySelector('input[type="text"][placeholder*="Search"]') as HTMLInputElement;
      if (searchInput) {
        searchInput.blur();
      }
      
      // Focus the cart panel to prevent focus from going back to search
      if (cartPanelRef.current) {
        cartPanelRef.current.focus();
      }
    }
  }, [isOpen]);

  const updateQuantity = (id: string, delta: number) => {
    const item = cart.find(cartItem => cartItem.id === id);
    if (item) {
      const newQuantity = Math.max(1, item.quantity + delta);
      const updated = cartService.updateQuantity(id, newQuantity, storageKey);
      setCart(updated);
    }
  };

  const removeItem = (id: string) => {
    const updated = cartService.removeItem(id, storageKey);
    setCart(updated);
  };

  const subtotal = cartService.getTotal(cart);
  const itemCount = cartService.getItemCount(cart);

  // Load applied promotion code from storage on mount
  useEffect(() => {
    const stored = localStorage.getItem('appliedPromoCode');
    if (stored) {
      setAppliedPromoCode(stored);
    }
  }, []);

  const handleRemovePromoCode = () => {
    setAppliedPromoCode(null);
    setPromoCode('');
    setPromoError(null);
    localStorage.removeItem('appliedPromoCode');
  };

  const handleApplyPromoCode = () => {
    if (!promoCode.trim()) {
      setPromoError('Please enter a promotion code');
      return;
    }

    const validation = promotionService.validatePromotion(
      promoCode,
      promotions,
      subtotal
    );

    if (validation.valid && validation.promotion) {
      setAppliedPromoCode(promoCode.toUpperCase().trim());
      setPromoCode('');
      setPromoError(null);
      localStorage.setItem('appliedPromoCode', promoCode.toUpperCase().trim());
    } else {
      setPromoError(validation.error || 'Invalid promotion code');
    }
  };

  const clearCart = () => {
    cartService.clearCart(storageKey);
    setCart([]);
    handleRemovePromoCode();
  };

  // Calculate discount if promotion is applied
  const discountCalculation = useMemo(() => {
    if (!appliedPromoCode || promotions.length === 0) {
      return null;
    }

    const validation = promotionService.validatePromotion(
      appliedPromoCode,
      promotions,
      subtotal
    );

    if (validation.valid && validation.promotion) {
      return promotionService.calculateDiscount(validation.promotion, subtotal);
    }

    return null;
  }, [appliedPromoCode, promotions, subtotal]);

  const finalTotal = discountCalculation?.finalTotal ?? subtotal;
  const discountAmount = discountCalculation?.discountAmount ?? 0;

  const handleCartOpen = () => {
    // Blur search input when opening cart
    const searchInput = document.querySelector('input[type="text"][placeholder*="Search"]') as HTMLInputElement;
    if (searchInput) {
      searchInput.blur();
    }
    setIsOpen(true);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const detail = { detail: isOpen };
    window.dispatchEvent(new CustomEvent('cart:visibility-changed', detail));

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
            className="fixed inset-0 bg-black/50"
            style={{ zIndex: 1000 }}
            onClick={() => setIsOpen(false)}
          />
          <div 
            ref={cartPanelRef}
            className="fixed right-0 top-0 h-full w-full sm:w-96 max-w-md bg-background shadow-lg flex flex-col"
            style={{ zIndex: 1000 }}
            tabIndex={-1}
          >
            <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Shopping Cart</h2>
                {itemCount > 0 && (
                  <p className="text-xs text-muted-foreground dark:text-gray-400 mt-0.5">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'} in cart
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-xs sm:text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:underline px-2 py-1"
                    aria-label="Clear cart"
                    title="Clear all items"
                  >
                    Clear
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-muted-foreground dark:text-gray-400 hover:text-foreground dark:hover:text-white p-1"
                  aria-label="Close cart"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              {cart.length === 0 ? (
                <div className="text-center py-6 sm:py-8 text-sm sm:text-base text-muted-foreground">
                  Your cart is empty
                </div>
              ) : (
                <div className="space-y-1.5">
                  {cart.map((item) => (
                    <div key={item.id} className="group flex gap-2 sm:gap-4 border-b border-gray-200 dark:border-white/10 pb-1.5 last:border-b-0 last:pb-0 hover:bg-gray-50/80 dark:hover:bg-white/10 rounded-lg p-2 transition-all duration-200">
                      {item.image && (
                        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded overflow-hidden bg-muted flex-shrink-0 group-hover:ring-2 group-hover:ring-blue-500 dark:group-hover:ring-blue-400 transition-all">
                          {ImageComponent ? (
                            <ImageComponent
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        {LinkComponent ? (
                          <LinkComponent
                            href={getProductUrl(item)}
                            className="text-sm sm:text-base font-semibold px-2 sm:px-4 py-2 rounded transition-colors line-clamp-2 no-underline text-gray-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400"
                          >
                            {item.name}
                          </LinkComponent>
                        ) : (
                          <a
                            href={getProductUrl(item)}
                            className="text-sm sm:text-base font-semibold px-2 sm:px-4 py-2 rounded transition-colors line-clamp-2 no-underline text-gray-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400"
                          >
                            {item.name}
                          </a>
                        )}
                        <p className="text-xs sm:text-sm text-muted-foreground dark:text-gray-400">
                          {currencySymbol}{item.price.toFixed(2)}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            className="w-6 h-6 sm:w-7 sm:h-7 text-xs sm:text-sm border border-gray-300 dark:border-white/20 rounded flex items-center justify-center hover:bg-muted dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 transition-colors"
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span className="text-sm sm:text-base min-w-[1.5rem] text-center text-gray-900 dark:text-white">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            className="w-6 h-6 sm:w-7 sm:h-7 text-xs sm:text-sm border border-gray-300 dark:border-white/20 rounded flex items-center justify-center hover:bg-muted dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 transition-colors"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="ml-auto text-red-600 dark:text-red-400 text-xs sm:text-sm hover:text-red-700 dark:hover:text-red-300 hover:underline transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-3 sm:p-4 border-t space-y-3 sm:space-y-4">
                {/* Promotion Code Section */}
                <div className="space-y-2">
                  {appliedPromoCode ? (
                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-green-800 dark:text-green-200">
                            {discountCalculation?.promotion.title || 'Promotion Applied'}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-400">
                            {appliedPromoCode}
                          </p>
                        </div>
                        <button
                          onClick={handleRemovePromoCode}
                          className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200 text-sm underline"
                          aria-label="Remove promotion code"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => {
                            setPromoCode(e.target.value.toUpperCase());
                            setPromoError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleApplyPromoCode();
                            }
                          }}
                          placeholder="Promo code"
                          className="flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <button
                          onClick={handleApplyPromoCode}
                          className="px-4 py-2 text-sm bg-muted hover:bg-muted/80 rounded-lg transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                      {promoError && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                          {promoError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Price Summary */}
                <div className="space-y-2 text-sm sm:text-base">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Items:</span>
                    <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal:</span>
                    <span>{currencySymbol}{subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-green-600 dark:text-green-400">
                      <span>Discount:</span>
                      <span>-{currencySymbol}{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base sm:text-lg font-bold pt-2 border-t">
                    <span>Total:</span>
                    <span>{currencySymbol}{finalTotal.toFixed(2)}</span>
                  </div>
                </div>
                {LinkComponent ? (
                  <LinkComponent
                    href={checkoutUrl}
                    onClick={() => setIsOpen(false)}
                    className="block w-full px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-center"
                  >
                    Checkout
                  </LinkComponent>
                ) : (
                  <a
                    href={checkoutUrl}
                    onClick={() => setIsOpen(false)}
                    className="block w-full px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-center"
                  >
                    Checkout
                  </a>
                )}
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
        <span>Cart</span>
        {itemCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full min-w-[1.25rem] h-5 px-1 flex items-center justify-center">
            {itemCount > 99 ? '99+' : itemCount}
          </span>
        )}
      </button>

      {cartOverlay}
    </>
  );
}

