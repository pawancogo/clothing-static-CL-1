'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { ShoppingBag, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { StockStatus } from '@/components/ui/stock-status';
import { useAuth } from '@/components/auth/AuthProvider';

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  image?: string | null;
  rating?: number | null;
  reviewCount?: number;
  inStock?: boolean;
  stockStatus?: {
    status: 'in_stock' | 'low_stock' | 'only_x_left' | 'out_of_stock';
    message: string;
    availableQuantity?: number;
  };
  discount?: number;
  featured?: boolean;
  className?: string;
  brand?: {
    name: string;
  } | null;
  showQuickView?: boolean;
  onQuickView?: (productId: string) => void;
}

export function ProductCard({
  id,
  name,
  slug,
  price,
  compareAtPrice,
  image,
  rating,
  reviewCount = 0,
  inStock = true,
  stockStatus,
  discount,
  featured,
  className,
  brand,
  showQuickView = false,
  onQuickView,
}: ProductCardProps) {
  const { authenticated, loading: authLoading } = useAuth();
  const [imageError, setImageError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [isInCart, setIsInCart] = useState(false);
  const [cartQuantity, setCartQuantity] = useState(0);
  
  // Check if item is in cart
  useEffect(() => {
    const checkCartStatus = async () => {
      if (!authenticated || authLoading) {
        setIsInCart(false);
        setCartQuantity(0);
        return;
      }

      try {
        const response = await fetch('/api/customer/cart', {
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          const cartItem = data.items?.find((item: any) => 
            item.product?.id === id || item.productId === id
          );
          
          if (cartItem) {
            setIsInCart(true);
            setCartQuantity(cartItem.quantity || 0);
          } else {
            setIsInCart(false);
            setCartQuantity(0);
          }
        }
      } catch (error) {
        // Silently fail - cart check is not critical
        console.debug('Cart check failed:', error);
      }
    };

    checkCartStatus();

    // Listen for cart updates
    const handleCartUpdate = () => {
      checkCartStatus();
    };

    window.addEventListener('cartUpdated', handleCartUpdate);
    window.addEventListener('cart:item-added', handleCartUpdate);

    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('cart:item-added', handleCartUpdate);
    };
  }, [id, authenticated, authLoading]);

  const discountPercent =
    discount ||
    (compareAtPrice && compareAtPrice > price
      ? Math.round(
          ((Number(compareAtPrice) - Number(price)) / Number(compareAtPrice)) * 100
        )
      : null);
  const savings =
    compareAtPrice && compareAtPrice > price
      ? Number(compareAtPrice) - Number(price)
      : null;
  const showRating = Boolean(rating && rating > 0);

  // Handle image URL - can be external URL (Unsplash) or local API path
  const imageUrl = image
    ? image.startsWith('http') || image.startsWith('/')
      ? image
      : `/api/images/${image}`
    : '/placeholder-product.jpg';
  
  // Check if it's an external URL (for Next.js Image optimization)
  const isExternalUrl = imageUrl.startsWith('http');

  const showImage =
    Boolean(image && imageUrl && imageUrl !== '/placeholder-product.jpg' && !imageError);
  const statusLabel = inStock ? 'Ready to ship' : 'Restocking soon';
  const statusStyles = inStock
    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
    : 'bg-amber-50 text-amber-700 border-amber-100';

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!inStock || isAddingToCart) return;

    // Check authentication first
    if (!authLoading && !authenticated) {
      toast.warning('Please sign in to add items to cart', {
        duration: 5000,
        action: {
          label: 'Sign In',
          onClick: () => window.location.href = '/auth/login?accountType=customer&redirectTo=' + encodeURIComponent(window.location.pathname)
        }
      });
      return;
    }

    setIsAddingToCart(true);

    try {
      if (authenticated) {
        // User is authenticated - use API
        const response = await fetch('/api/customer/cart', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            productId: id,
            productSlug: slug,
            quantity: 1,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          
          // Update cart status
          setIsInCart(true);
          setCartQuantity(prev => prev + 1);
          setAddedToCart(true);
          
          // Show success message
          toast.success(
            isInCart ? 'Cart updated!' : 'Added to cart!',
            {
              duration: 3000,
              description: `${name}${isInCart ? ` (${cartQuantity + 1} in cart)` : ''}`,
              icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
            }
          );
          
          // Dispatch cart update events (same as product detail page)
          if (typeof window !== 'undefined') {
            // Method 1: Custom event with details
            window.dispatchEvent(new CustomEvent('cart:item-added', {
              detail: {
                productId: id,
                quantity: 1,
                item: data
              }
            }));
            
            // Method 2: Standard event
            window.dispatchEvent(new Event('cartUpdated'));
            
            // Method 3: Custom cartUpdated event with details
            window.dispatchEvent(new CustomEvent('cartUpdated', { 
              detail: { 
                action: 'add', 
                item: data,
                productId: id,
                quantity: 1
              } 
            }));
            
            // Method 4: Storage event
            const timestamp = Date.now().toString();
            try {
              window.localStorage.setItem('cartLastUpdated', timestamp);
              window.dispatchEvent(new StorageEvent('storage', {
                key: 'cartLastUpdated',
                newValue: timestamp,
                oldValue: window.localStorage.getItem('cartLastUpdated'),
                storageArea: window.localStorage,
                url: window.location.href
              }));
            } catch (e) {
              console.debug('localStorage not available');
            }
          }
          
          setTimeout(() => {
            setAddedToCart(false);
          }, 2000);
          setIsAddingToCart(false);
          return;
        } else if (response.status === 401) {
          toast.warning('Please sign in to add items to cart', {
            duration: 5000,
            action: {
              label: 'Sign In',
              onClick: () => window.location.href = '/auth/login?accountType=customer&redirectTo=' + encodeURIComponent(window.location.pathname)
            }
          });
          setIsAddingToCart(false);
          return;
        } else {
          const errorData = await response.json().catch(() => ({ error: 'Failed to add to cart' }));
          toast.error(errorData.error || 'Failed to add to cart. Please try again.');
          setIsAddingToCart(false);
          return;
        }
      }

      // Not authenticated - show sign in prompt
      toast.warning('Please sign in to add items to cart', {
        duration: 5000,
        action: {
          label: 'Sign In',
          onClick: () => window.location.href = '/auth/login?accountType=customer&redirectTo=' + encodeURIComponent(window.location.pathname)
        }
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error('Failed to add to cart. Please try again.');
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <div className={cn(
      'group relative flex h-full flex-col overflow-hidden border border-gray-200 bg-white transition-all duration-300 hover:shadow-lg',
      className
    )}>
      {/* Image Container */}
      <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
        {showImage ? (
          <Link href={`/products/${id}`} className="block h-full w-full">
            {isExternalUrl ? (
              <img
                src={imageUrl}
                alt={name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
                onError={() => setImageError(true)}
              />
            ) : (
              <Image
                src={imageUrl}
                alt={name}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                unoptimized={true}
                onError={() => setImageError(true)}
              />
            )}
          </Link>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-100">
            <ShoppingBag className="h-12 w-12 text-gray-300" />
          </div>
        )}

        {/* Discount Badge */}
        {discountPercent && discountPercent > 0 && (
          <div className="absolute left-2 top-2 z-10 rounded bg-red-500 px-2 py-1 text-xs font-bold text-white">
            {discountPercent}% OFF
          </div>
        )}

        {/* Rating overlay on image */}
        {showRating && (
          <div className="absolute top-3 right-3 z-10 bg-white/90 backdrop-blur-sm rounded-md px-2 py-1 flex items-center gap-1.5 shadow-md">
            <svg
              className="w-3.5 h-3.5 text-yellow-400 fill-current"
              viewBox="0 0 20 20"
            >
              <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
            </svg>
            <span className="text-xs font-semibold text-gray-700">
              {Number(rating).toFixed(1)}
            </span>
            {reviewCount > 0 && (
              <span className="text-xs text-gray-500">({reviewCount})</span>
            )}
          </div>
        )}
      </div>

      {/* Product Info - Myntra Style */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        {/* Brand */}
        {brand?.name && (
          <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
            {brand.name}
          </p>
        )}

        {/* Product Name */}
        <Link href={`/products/${id}`}>
          <h3 className="line-clamp-2 text-sm font-medium text-gray-900 transition-colors hover:text-blue-600">
            {name}
          </h3>
        </Link>

        {/* Price Section */}
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-gray-900">
              ₹{Number(price).toLocaleString('en-IN')}
            </span>
            {compareAtPrice && compareAtPrice > price && (
              <>
                <span className="text-xs text-gray-500 line-through">
                  M.R.P.: ₹{Number(compareAtPrice).toLocaleString('en-IN')}
                </span>
                {discountPercent && discountPercent > 0 && (
                  <span className="text-xs font-semibold text-green-600">
                    ({discountPercent}% off)
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Stock Status */}
        {stockStatus && (
          <div className="mt-1">
            <StockStatus stockStatus={stockStatus} size="sm" />
          </div>
        )}

        {/* Delivery Info */}
        <p className="text-xs text-gray-600">
          FREE delivery {new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
        </p>

        {/* Add to Cart Button */}
        <button
          onClick={handleAddToCart}
          disabled={!inStock || isAddingToCart || addedToCart || authLoading}
          className={cn(
            "mt-2 flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed",
            addedToCart || isInCart
              ? "bg-green-600 text-white hover:bg-green-700"
              : isAddingToCart
              ? "bg-blue-500 text-white cursor-wait"
              : inStock
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-gray-400 text-white cursor-not-allowed"
          )}
        >
          {addedToCart || isInCart ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              {isInCart && cartQuantity > 0 ? `In Cart (${cartQuantity})` : 'Added to Cart!'}
            </>
          ) : isAddingToCart ? (
            <>
              <span className="animate-spin">⏳</span>
              Adding...
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" />
              {inStock ? 'Add to Cart' : 'Out of Stock'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

