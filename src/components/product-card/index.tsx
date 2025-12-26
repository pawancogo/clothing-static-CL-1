'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { ShoppingBag, Check, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { StockStatus } from '@/components/ui/stock-status';
import { useAuth } from '@/components/auth/AuthProvider';
import { cartService } from '@/services/cart-service';
import { getImageUrl } from '@/lib/images';

interface ProductCardProps {
  product: {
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
    price_min?: number | null;
    price_max?: number | null;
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
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const { authenticated, loading: authLoading } = useAuth();
  const [imageError, setImageError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [isInCart, setIsInCart] = useState(false);
  const [cartQuantity, setCartQuantity] = useState(0);

  // Generate image URL (use CDN URL if available, otherwise construct from S3 key)
  const imageUrl = product.image?.url ||
    (product.image?.s3_key ? `/api/images/${product.image.s3_key}` : null) ||
    (product.image?.medium_key ? `/api/images/${product.image.medium_key}` : null) ||
    (product.image?.thumbnail_key ? `/api/images/${product.image.thumbnail_key}` : null);

  const priceMin = product.price_min ?? 0;
  const priceMax = product.price_max ?? 0;
  const comparePrice = product.compare_price ?? null;
  
  const discountPercent = comparePrice && comparePrice > priceMin
    ? Math.round(((comparePrice - priceMin) / comparePrice) * 100)
    : 0;

  const priceDisplay = priceMin === priceMax
    ? `₹${priceMin.toLocaleString('en-IN')}`
    : `₹${priceMin.toLocaleString('en-IN')} - ₹${priceMax.toLocaleString('en-IN')}`;

  const ratingDisplay = product.rating && product.rating.average
    ? product.rating.average.toFixed(1)
    : null;

  // Check if product is already in cart
  useEffect(() => {
    const checkCartStatus = async () => {
      if (!authenticated && authLoading) {
        setIsInCart(false);
        setCartQuantity(0);
        return;
      }

      try {
        if (authenticated) {
          // Check server-side cart if authenticated
          const response = await fetch('/api/customer/cart', {
            credentials: 'include',
          });
          if (response.ok) {
            const data = await response.json();
            const cartItem = data.items?.find((item: any) => 
              item.product?.id === product.id || item.productId === product.id
            );
            if (cartItem) {
              setIsInCart(true);
              setCartQuantity(cartItem.quantity || 0);
            } else {
              setIsInCart(false);
              setCartQuantity(0);
            }
          }
        } else {
          // Check localStorage for guest users
          if (typeof window !== 'undefined') {
            const localCart = JSON.parse(localStorage.getItem('cart') || '[]');
            const localItem = localCart.find((item: any) => item.id === product.id);
            if (localItem) {
              setIsInCart(true);
              setCartQuantity(localItem.quantity || 1);
            } else {
              setIsInCart(false);
              setCartQuantity(0);
            }
          }
        }
      } catch (error) {
        // Silently fail - cart check is optional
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
  }, [product.id, authenticated, authLoading]);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!product.in_stock || isAddingToCart) return;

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
            productId: product.id,
            productSlug: product.slug,
            quantity: 1,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          
          // Update cart status
          setAddedToCart(true);
          setIsInCart(true);
          setCartQuantity(prev => prev + 1);
          
          // Show success message
          toast.success(
            isInCart ? 'Cart updated!' : 'Added to cart!',
            {
              duration: 3000,
              description: `${product.name}${isInCart ? ` (${cartQuantity + 1} in cart)` : ''}`,
              icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
            }
          );
          
          // Dispatch cart update events
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cart:item-added', {
              detail: {
                productId: product.id,
                quantity: 1,
                item: data
              }
            }));
            window.dispatchEvent(new Event('cartUpdated'));
          }
          
          setTimeout(() => {
            setAddedToCart(false);
          }, 2000);
          setIsAddingToCart(false);
          return;
        } else {
          const errorData = await response.json().catch(() => ({ error: 'Failed to add to cart' }));
          toast.error(errorData.error || 'Failed to add to cart. Please try again.');
          setIsAddingToCart(false);
          return;
        }
      } else {
        // Guest user - use localStorage cart
        const imageUrl = product.image ? getImageUrl(product.image, 'thumbnail') : '';
        const price = product.price_min || 0;
        
        cartService.addItem({
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: price,
          image: imageUrl || '',
          quantity: 1,
          collection: product.category?.name || undefined
        });
        
        setAddedToCart(true);
        setIsInCart(true);
        setCartQuantity(prev => prev + 1);
        
        toast.success('Added to cart!', {
          duration: 3000,
          description: product.name,
          icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
        });
        
        // Dispatch cart update events
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('cartUpdated'));
        }
        
        setTimeout(() => {
          setAddedToCart(false);
        }, 2000);
        setIsAddingToCart(false);
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error('Failed to add to cart. Please try again.');
      setIsAddingToCart(false);
    }
  };

  return (
    <div className="group relative flex h-full flex-col overflow-hidden border border-gray-200 bg-white transition-all duration-300 hover:shadow-lg">
      {/* Image Container */}
      <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
        {imageUrl && !imageError ? (
          <div className="relative h-full w-full">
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
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                onError={() => setImageError(true)}
              />
            </Link>
          </div>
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

        {/* Rating overlay on image */}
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

      {/* Product Info - Compact Style */}
      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
        {/* Brand */}
        {product.brand?.name && (
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide line-clamp-1">
            {product.brand.name}
          </p>
        )}

        {/* Product Name */}
        <Link 
          href={`/products/${product.id}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <h3 className="line-clamp-2 text-xs font-medium text-gray-900 transition-colors hover:text-blue-600 leading-tight">
            {product.name}
          </h3>
        </Link>

        {/* Rating */}
        {ratingDisplay && product.rating && product.rating.count > 0 && (
          <div className="flex items-center gap-1 text-[10px]">
            <div className="flex items-center gap-0.5">
              <svg
                className="w-3 h-3 text-yellow-400 fill-current"
                viewBox="0 0 20 20"
              >
                <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
              </svg>
              <span className="font-semibold text-gray-900 text-[10px]">{ratingDisplay}</span>
            </div>
            <span className="text-gray-500 text-[10px]">({product.rating.count})</span>
          </div>
        )}

        {/* Price Section */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm font-bold text-gray-900">
              ₹{priceMin.toLocaleString('en-IN')}
            </span>
            {comparePrice && comparePrice > priceMin && (
              <>
                <span className="text-[10px] text-gray-500 line-through">
                  ₹{comparePrice.toLocaleString('en-IN')}
                </span>
                {discountPercent > 0 && (
                  <span className="text-[10px] font-semibold text-green-600">
                    {discountPercent}% off
                  </span>
                )}
              </>
            )}
          </div>
          {/* Stock Status */}
          {product.stock_status && (
            <div className="mt-1">
              <StockStatus stockStatus={product.stock_status} size="sm" />
            </div>
          )}
        </div>

        {/* Add to Cart Button */}
        <button
          onClick={handleAddToCart}
          disabled={!product.in_stock || isAddingToCart || addedToCart || authLoading}
          className={`mt-1 flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${
            addedToCart || isInCart
              ? 'bg-green-600 text-white hover:bg-green-700'
              : isAddingToCart
              ? 'bg-blue-500 text-white cursor-wait'
              : product.in_stock
              ? 'bg-primary text-primary-foreground hover:bg-primary/90'
              : 'bg-gray-400 text-white cursor-not-allowed'
          }`}
        >
          {addedToCart || isInCart ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isInCart && cartQuantity > 0 ? `In Cart (${cartQuantity})` : 'Added to Cart!'}
            </>
          ) : isAddingToCart ? (
            <>
              <span className="animate-spin text-xs">⏳</span>
              Adding...
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" />
              {product.in_stock ? 'Add to Cart' : 'Out of Stock'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

