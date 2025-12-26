'use client';

import { useState } from 'react';
import { cartService, type CartItem } from '@/services/cart-service';
import { toast } from 'sonner';

/**
 * Product interface - define your product type here or import from your types
 */
export interface Product {
  id: string;
  slug: string;
  name: string;
  price: number;
  images?: string[];
  inStock: boolean;
  stockQuantity?: number;
  collection?: string;
  [key: string]: unknown; // Allow additional properties
}

export interface AddToCartButtonProps {
  product: Product;
  /**
   * Callback when item is added to cart
   */
  onAddToCart?: (item: {
    id: string;
    slug: string;
    name: string;
    price: number;
    image: string;
    collection?: string;
    quantity: number;
  }) => void;
  /**
   * Custom storage key (default: 'cart')
   */
  storageKey?: string;
  /**
   * Optional className for the container
   */
  className?: string;
}

export function AddToCartButton({ 
  product, 
  onAddToCart,
  storageKey = 'cart',
  className = ''
}: AddToCartButtonProps) {
  const [quantity, setQuantity] = useState(1);
  const [inputValue, setInputValue] = useState('1');
  const [added, setAdded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddToCart = async () => {
    if (!product.inStock) return;

    const cartItem: CartItem = {
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || '',
      collection: product.collection,
      quantity,
    };

    const fallbackToLocal = () => {
      if (onAddToCart) {
        onAddToCart(cartItem);
      } else {
        cartService.addItem(cartItem, storageKey);
      }
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cartUpdated'));
      }
    };

    try {
      setIsSubmitting(true);
      const response = await fetch('/api/customer/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          productId: product.id,
          productSlug: product.slug,
          quantity,
        }),
      });

      if (response.ok) {
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('cartUpdated'));
        }
      } else if (response.status === 401) {
        fallbackToLocal();
        toast.warning('Sign in to check out faster');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to add to cart');
      }
    } catch {
      fallbackToLocal();
    } finally {
      setIsSubmitting(false);
    }
  };

  const maxQuantity = product.stockQuantity || 500;

  const handleDecrease = () => {
    if (quantity > 1) {
      const newQuantity = quantity - 1;
      setQuantity(newQuantity);
      setInputValue(String(newQuantity));
    }
  };

  const handleIncrease = () => {
    if (quantity < maxQuantity) {
      const newQuantity = quantity + 1;
      setQuantity(newQuantity);
      setInputValue(String(newQuantity));
    }
  };

  return (
    <div className={`space-y-3 sm:space-y-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        <label htmlFor="quantity" className="text-sm font-semibold">
          Quantity:
        </label>
        <div className="flex items-center gap-0 border rounded overflow-hidden">
          <button
            type="button"
            onClick={handleDecrease}
            disabled={!product.inStock || quantity <= 1}
            className="px-3 py-2 bg-muted hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm sm:text-base font-semibold"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <input
            id="quantity"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={inputValue}
            onFocus={(e) => {
              e.target.select();
            }}
            onChange={(e) => {
              const newValue = e.target.value;
              // Allow empty string while typing
              if (newValue === '') {
                setInputValue('');
                return;
              }
              // Only allow numeric input
              if (/^\d+$/.test(newValue)) {
                const numValue = parseInt(newValue, 10);
                if (!isNaN(numValue)) {
                  // Allow inputValue to exceed stockQuantity temporarily for UX message
                  // But clamp quantity to maxQuantity for actual cart operations
                  setInputValue(newValue);
                  const minQuantity = 1;
                  const clampedValue = Math.max(minQuantity, Math.min(numValue, maxQuantity));
                  setQuantity(clampedValue);
                }
              }
            }}
            onBlur={(e) => {
              // Ensure value is valid when input loses focus
              const value = parseInt(e.target.value, 10);
              if (isNaN(value) || value < 1) {
                setInputValue('1');
                setQuantity(1);
              } else if (value > maxQuantity) {
                setInputValue(String(maxQuantity));
                setQuantity(maxQuantity);
              } else {
                setInputValue(String(value));
                setQuantity(value);
              }
            }}
            onKeyDown={(e) => {
              // Prevent non-numeric keys except backspace, delete, arrow keys, etc.
              if (!/[0-9]/.test(e.key) && 
                  !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key)) {
                e.preventDefault();
              }
            }}
            className="w-16 sm:w-20 px-2 py-2 border-x text-center text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!product.inStock}
            aria-label="Quantity"
          />
          <button
            type="button"
            onClick={handleIncrease}
            disabled={!product.inStock || quantity >= maxQuantity}
            className="px-3 py-2 bg-muted hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm sm:text-base font-semibold"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        {product.stockQuantity && parseInt(inputValue, 10) > product.stockQuantity && (
          <p className="text-xs sm:text-sm text-destructive mt-1">
            Only {product.stockQuantity} {product.stockQuantity === 1 ? 'item' : 'items'} available in stock
          </p>
        )}
      </div>
      <button
        onClick={handleAddToCart}
        disabled={!product.inStock || added || isSubmitting}
        className="w-full px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {added
          ? 'Added to Cart!'
          : isSubmitting
            ? 'Adding...'
            : product.inStock
              ? 'Add to Cart'
              : 'Out of Stock'}
      </button>
    </div>
  );
}

