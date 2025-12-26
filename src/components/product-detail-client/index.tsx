'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Product360View } from '../product-360-view';
import { ProductGrid } from '../product-grid';
import { getImageUrl } from '@/lib/images';
import { formatPrice, calculateDiscountPercent } from '@/lib/product-helpers';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, Maximize2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { cartService } from '@/services/cart-service';

interface ProductDetailClientProps {
  product: {
    id: string;
    name: string;
    slug: string;
    description?: string;
    short_description?: string;
    category: {
      id: string;
      name: string;
      slug: string;
    };
    brand?: {
      id: string;
      name: string;
    } | null;
    images: Array<{
      id: string;
      s3_key: string;
      url?: string;
      alt_text?: string;
      is_360_view: boolean;
      group_360_id?: string;
    }>;
    _360_views?: Record<string, Array<{
      id: string;
      s3_key: string;
      url?: string;
      order_index: number;
    }>>;
    variants: Array<{
      id: string;
      sku: string;
      name?: string;
      price: number;
      base_price: number;
      compare_price?: number | null;
      currency: string;
      in_stock: boolean;
      available_quantity: number;
      attributes: Record<string, string>;
      images: Array<{
        id: string;
        s3_key: string;
        url?: string;
        alt_text?: string;
      }>;
    }>;
    price_min: number;
    price_max: number;
    rating: {
      average: number | null;
      count: number;
      distribution?: Record<string, number>;
    };
    reviews?: Array<{
      id: string;
      user: {
        name: string;
        image?: string;
      } | null;
      rating: number;
      title?: string;
      comment?: string;
      helpful_count: number;
      created_at: string;
      media: Array<{
        id: string;
        s3_key: string;
        url?: string;
        media_type: string;
      }>;
    }>;
    review_count: number;
    product_type?: {
      key: string;
      name: string;
    } | null;
    supplier?: {
      id: string;
      name: string;
      slug: string;
      lead_time_days?: number | null;
    } | null;
  };
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { authenticated, loading: authLoading } = useAuth();
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0]?.id || null);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [show360View, setShow360View] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);
  const [imageZoom, setImageZoom] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const [quantity, setQuantity] = useState(1);
  const [quantityInput, setQuantityInput] = useState('1');
  const [lastAddedItem, setLastAddedItem] = useState<{ name: string; variant: string } | null>(null);
  const [cartVariantInfo, setCartVariantInfo] = useState<{ variantId: string; quantity: number } | null>(null);
  const [isInCart, setIsInCart] = useState(false);
  const [quantityWarning, setQuantityWarning] = useState<string | null>(null);

  const currentVariant = product.variants.find(v => v.id === selectedVariant) || product.variants[0];
  const currentPrice = currentVariant?.price || product.price_min;
  const comparePrice = currentVariant?.compare_price;
  const discountPercent = calculateDiscountPercent(comparePrice, currentPrice);

  // Get images for current variant or product
  const displayImages = currentVariant?.images.length > 0 
    ? currentVariant.images 
    : product.images;

  const currentImage = displayImages[selectedImageIndex];
  const imageUrl = getImageUrl(currentImage);

  // Get 360° view images if available
  const has360View = product.images.some(img => img.is_360_view);
  const first360Group = has360View && product._360_views 
    ? Object.values(product._360_views)[0] 
    : null;

  // Find variant by selected attributes
  const handleAttributeChange = (key: string, value: string) => {
    const newAttributes = { ...selectedAttributes, [key]: value };
    setSelectedAttributes(newAttributes);

    const matchingVariant = product.variants.find(v => {
      return Object.keys(newAttributes).every(
        attrKey => v.attributes[attrKey] === newAttributes[attrKey]
      );
    });

    if (matchingVariant) {
      setSelectedVariant(matchingVariant.id);
      setSelectedImageIndex(0);
    }
  };

  // Get available attribute values
  const getAttributeValues = (key: string): string[] => {
    const values = new Set<string>();
    product.variants.forEach(v => {
      const value = v.attributes[key];
      if (value) values.add(value);
    });
    return Array.from(values).sort();
  };

  const attributeKeys = Array.from(
    new Set(product.variants.flatMap(v => Object.keys(v.attributes)))
  );

  // Check if coming from cart and highlight variant
  useEffect(() => {
    // Check URL params first
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const variantIdFromUrl = urlParams.get('variant');
      
      if (variantIdFromUrl) {
        const variant = product.variants.find(v => v.id === variantIdFromUrl);
        if (variant) {
          setSelectedVariant(variant.id);
          setSelectedAttributes(variant.attributes || {});
          setCartVariantInfo({ variantId: variant.id, quantity: 1 });
          setIsInCart(true);
          
          // Clear URL param after using it
          window.history.replaceState({}, '', window.location.pathname);
          
          // Scroll to variant selection after a brief delay
          setTimeout(() => {
            const variantSection = document.getElementById('variant-selection');
            if (variantSection) {
              variantSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 300);
        }
      }
      
      // Check sessionStorage for cart context
      const cartContext = sessionStorage.getItem('cartContext');
      if (cartContext) {
        try {
          const context = JSON.parse(cartContext);
          if (context.variantId && context.fromCart) {
            const variant = product.variants.find(v => v.id === context.variantId);
            if (variant) {
              setSelectedVariant(variant.id);
              setSelectedAttributes(variant.attributes || {});
              setCartVariantInfo({ variantId: context.variantId, quantity: context.quantity || 1 });
              setIsInCart(true);
              const qty = context.quantity || 1;
              setQuantity(qty);
              setQuantityInput(String(qty));
              
              // Clear sessionStorage
              sessionStorage.removeItem('cartContext');
              
              // Scroll to variant selection
              setTimeout(() => {
                const variantSection = document.getElementById('variant-selection');
                if (variantSection) {
                  variantSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }, 300);
            }
          }
        } catch (e) {
          console.debug('Failed to parse cart context');
        }
      }
    }
  }, [product.variants]);

  // Check if current variant is in cart
  useEffect(() => {
    const checkCartStatus = async () => {
      if (!authenticated || !selectedVariant) {
        setIsInCart(false);
        return;
      }

      try {
        const response = await fetch('/api/customer/cart', {
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          const cartItem = data.items?.find((item: any) => 
            item.variant?.id === selectedVariant || item.variantId === selectedVariant
          );
          
          if (cartItem) {
            setIsInCart(true);
            const qty = cartItem.quantity || 1;
            setCartVariantInfo({
              variantId: selectedVariant,
              quantity: qty
            });
            setQuantity(qty);
            setQuantityInput(String(qty));
          } else {
            setIsInCart(false);
            setCartVariantInfo(null);
          }
        }
      } catch (error) {
        console.debug('Cart check failed:', error);
      }
    };

    if (authenticated && selectedVariant) {
      checkCartStatus();
    }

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
  }, [selectedVariant, authenticated]);

  // Image navigation
  const nextImage = () => {
    setSelectedImageIndex((prev) => (prev + 1) % displayImages.length);
  };

  const prevImage = () => {
    setSelectedImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (showLightbox) {
        if (e.key === 'ArrowLeft') prevImage();
        if (e.key === 'ArrowRight') nextImage();
        if (e.key === 'Escape') setShowLightbox(false);
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showLightbox, displayImages.length]);

  // Handle image zoom on mouse move
  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageZoom) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPosition({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  };

  const handleAddToCart = async () => {
    if (!currentVariant) {
      toast.error('Please select a variant (size, color, etc.)');
      return;
    }

    if (!currentVariant.in_stock) {
      toast.error('This variant is out of stock');
      return;
    }

    if (quantity < 1) {
      toast.error('Please select a quantity');
      return;
    }

    // Validate quantity doesn't exceed available stock
    const maxAvailable = currentVariant?.available_quantity;
    if (maxAvailable !== null && maxAvailable !== undefined && quantity > maxAvailable) {
      toast.error(`Only ${maxAvailable} ${maxAvailable === 1 ? 'item is' : 'items are'} available. Please adjust the quantity.`);
      setQuantity(maxAvailable);
      setQuantityInput(String(maxAvailable));
      setQuantityWarning(null);
      return;
    }

    try {
      setIsAddingToCart(true);
      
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
            variantId: currentVariant.id,
            quantity: quantity,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const variantAttributes = Object.entries(currentVariant.attributes || {})
            .map(([key, value]) => `${key}: ${value}`)
            .join(', ');
          
          // Store last added item for visual feedback
          setLastAddedItem({
            name: product.name,
            variant: variantAttributes || 'Default'
          });
          
          // Show success message with item details
          toast.success(
            `Added to cart!`,
            { 
              duration: 3000,
              description: `${quantity} ${quantity === 1 ? 'item' : 'items'} of ${product.name}${variantAttributes ? ` (${variantAttributes})` : ''}`,
              icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
            }
          );
          
          setAddedToCart(true);
          
          // Dispatch cart update events
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cart:item-added', {
              detail: {
                productId: product.id,
                variantId: currentVariant.id,
                quantity: quantity,
                item: data
              }
            }));
            window.dispatchEvent(new Event('cartUpdated'));
          }
          
          // Reset after showing success
          setTimeout(() => {
            setAddedToCart(false);
            setQuantity(1);
            setQuantityInput('1');
            setLastAddedItem(null);
          }, 3000);
        } else {
          const errorData = await response.json().catch(() => ({ error: 'Failed to add to cart' }));
          
          // Handle cart limit error specifically
          if (errorData.code === 'CART_LIMIT_EXCEEDED') {
            toast.error(errorData.error || `Cart limit reached. Maximum ${errorData.maxItems || 50} items allowed.`, {
              duration: 6000,
              action: {
                label: 'View Cart',
                onClick: () => window.location.href = '/customer/cart'
              }
            });
          } else {
            toast.error(errorData.error || 'Failed to add to cart. Please try again.');
          }
          console.error('Add to cart error:', errorData);
        }
      } else {
        // Guest user - use localStorage cart
        const variantAttributes = Object.entries(currentVariant.attributes || {})
          .map(([key, value]) => `${key}: ${value}`)
          .join(', ');
        
        const imageUrl = displayImages[0] ? getImageUrl(displayImages[0], 'thumbnail') : '';
        const price = currentPrice;
        
        // Create a unique ID for variant-based cart items
        const cartItemId = `${product.id}-${currentVariant.id}`;
        
        // Add to localStorage cart
        cartService.addItem({
          id: cartItemId,
          slug: product.slug,
          name: `${product.name}${variantAttributes ? ` (${variantAttributes})` : ''}`,
          price: price,
          image: imageUrl || '',
          quantity: quantity,
          collection: product.category?.name || undefined
        });
        
        // Store last added item for visual feedback
        setLastAddedItem({
          name: product.name,
          variant: variantAttributes || 'Default'
        });
        
        toast.success(
          `Added to cart!`,
          { 
            duration: 3000,
            description: `${quantity} ${quantity === 1 ? 'item' : 'items'} of ${product.name}${variantAttributes ? ` (${variantAttributes})` : ''}`,
            icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
          }
        );
        
        setAddedToCart(true);
        
        // Dispatch cart update events
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('cartUpdated'));
        }
        
        // Reset after showing success
        setTimeout(() => {
          setAddedToCart(false);
          setQuantity(1);
          setQuantityInput('1');
          setLastAddedItem(null);
        }, 3000);
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error('Failed to add to cart. Please try again.');
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 md:py-8">
      {/* Breadcrumbs */}
      <nav className="mb-6 text-sm">
        <Link href="/" className="text-gray-500 hover:text-gray-700">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/products?category=${product.category.slug}`} className="text-gray-500 hover:text-gray-700">
          {product.category.name}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Images */}
        <div className="space-y-4">
          {show360View && first360Group ? (
            <Product360View
              images={first360Group}
              productName={product.name}
              autoRotate={false}
            />
          ) : (
            <>
              {/* Main Image Container */}
              <div className="relative group">
                <div 
                  className={`relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-${imageZoom ? 'zoom-out' : 'zoom-in'} transition-all ${
                    imageZoom ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onMouseMove={handleImageMouseMove}
                  onMouseLeave={() => setImageZoom(false)}
                  onClick={() => !imageZoom && setShowLightbox(true)}
                >
                  {imageUrl ? (
                    <>
                      <Image
                        src={imageUrl}
                        alt={currentImage?.alt_text || product.name}
                        fill
                        className={`object-contain transition-transform duration-300 ${
                          imageZoom ? 'scale-150' : 'scale-100'
                        }`}
                        style={imageZoom ? {
                          transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`
                        } : {}}
                        priority={selectedImageIndex === 0}
                      />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-gray-400">No image</span>
                    </div>
                  )}

                  {/* Navigation Arrows */}
                  {displayImages.length > 1 && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          prevImage();
                        }}
                        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white px-3 py-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="w-5 h-5 text-gray-700" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          nextImage();
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white px-3 py-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Next image"
                      >
                        <ChevronRight className="w-5 h-5 text-gray-700" />
                      </button>
                    </>
                  )}

                  {/* Image Counter */}
                  {displayImages.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-3 py-1 rounded-full text-sm font-medium">
                      {selectedImageIndex + 1} / {displayImages.length}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="absolute top-4 right-4 flex gap-2">
                    {/* Zoom Toggle */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setImageZoom(!imageZoom);
                      }}
                      className="bg-white/90 hover:bg-white px-3 py-2 rounded-md text-sm font-medium shadow-md flex items-center gap-1.5"
                      title={imageZoom ? 'Zoom out' : 'Zoom in'}
                    >
                      {imageZoom ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                    </button>
                    
                    {/* Fullscreen/Lightbox */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowLightbox(true);
                      }}
                      className="bg-white/90 hover:bg-white px-3 py-2 rounded-md text-sm font-medium shadow-md"
                      title="View fullscreen"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>

                    {/* 360° View Button */}
                    {has360View && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShow360View(!show360View);
                        }}
                        className="bg-white/90 hover:bg-white px-3 py-2 rounded-md text-sm font-medium shadow-md"
                      >
                        {show360View ? 'Exit 360°' : 'View 360°'}
                      </button>
                    )}
                  </div>

                  {/* Discount Badge */}
                  {discountPercent > 0 && (
                    <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1.5 rounded-md text-sm font-semibold shadow-lg z-10">
                      {discountPercent}% OFF
                    </div>
                  )}
                </div>
              </div>

              {/* Enhanced Thumbnail Gallery */}
              {displayImages.length > 1 && (
                <div className="relative">
                  <div className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                    {displayImages.map((img, index) => {
                      const thumbUrl = getImageUrl(img, 'thumbnail');
                      return (
                        <button
                          key={img.id}
                          onClick={() => setSelectedImageIndex(index)}
                          className={`relative flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 transition-all snap-start ${
                            index === selectedImageIndex
                              ? 'border-blue-600 ring-2 ring-blue-200 scale-105'
                              : 'border-transparent hover:border-gray-300'
                          }`}
                        >
                          {thumbUrl ? (
                            <Image
                              src={thumbUrl}
                              alt={img.alt_text || `${product.name} - ${index + 1}`}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-100" />
                          )}
                          {index === selectedImageIndex && (
                            <div className="absolute inset-0 bg-blue-600/20" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Lightbox Modal */}
        {showLightbox && (
          <div 
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setShowLightbox(false)}
          >
            {/* Close Button - Large and Prominent - Always on top */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowLightbox(false);
              }}
              className="fixed top-6 right-6 text-white hover:text-gray-200 z-[110] bg-black/70 hover:bg-black/90 rounded-full p-4 shadow-2xl border-2 border-white/50 transition-all transform hover:scale-110 flex items-center justify-center min-w-[56px] min-h-[56px] backdrop-blur-sm"
              aria-label="Close lightbox"
            >
              <X className="w-8 h-8 text-white" />
            </button>
            
            {/* Close hint text - More visible */}
            <div className="fixed top-6 left-1/2 -translate-x-1/2 text-white text-sm z-[110] bg-black/90 backdrop-blur-sm px-6 py-3 rounded-full border border-white/30 shadow-lg">
              <span className="font-medium">Press ESC</span> or <span className="font-medium">click outside</span> to close
            </div>

            <div 
              className="relative max-w-7xl w-full h-full flex items-center justify-center z-[105]"
              onClick={(e) => e.stopPropagation()}
            >
              {imageUrl && (
                <Image
                  src={imageUrl}
                  alt={currentImage?.alt_text || product.name}
                  width={1200}
                  height={1200}
                  className="max-w-full max-h-[90vh] object-contain"
                  priority
                />
              )}

              {/* Lightbox Navigation */}
              {displayImages.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage();
                    }}
                    className="absolute left-4 bg-white/20 hover:bg-white/30 text-white px-5 py-3 rounded-full backdrop-blur-sm transition-all z-[106] border border-white/30"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage();
                    }}
                    className="absolute right-4 bg-white/20 hover:bg-white/30 text-white px-5 py-3 rounded-full backdrop-blur-sm transition-all z-[106] border border-white/30"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                  
                  {/* Lightbox Image Counter */}
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/80 text-white px-6 py-3 rounded-full text-sm font-medium z-[106] border border-white/20 backdrop-blur-sm">
                    {selectedImageIndex + 1} / {displayImages.length}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Product Info */}
        <div className="space-y-6">
          {/* Category & Brand */}
          <div className="flex items-center gap-4 text-sm">
            <Link
              href={`/products?category=${product.category.slug}`}
              className="text-blue-600 hover:text-blue-800"
            >
              {product.category.name}
            </Link>
            {product.brand && (
              <>
                <span className="text-gray-400">•</span>
                <span className="text-gray-600">{product.brand.name}</span>
              </>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl md:text-4xl font-bold">{product.name}</h1>

          {/* Supplier Info */}
          {product.supplier && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span>Sold by</span>
              <Link
                href={`/products?supplier_ids=${product.supplier.id}`}
                className="font-medium text-gray-900 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {product.supplier.name}
              </Link>
              {product.supplier.lead_time_days && (
                <span className="text-xs text-gray-500 dark:text-gray-500">
                  • Usually ships in {product.supplier.lead_time_days} days
                </span>
              )}
            </div>
          )}

          {/* Rating */}
          {product.rating.average && (
            <div className="flex items-center gap-2">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className={`w-5 h-5 ${
                      i < Math.round(product.rating.average!)
                        ? 'text-yellow-400 fill-current'
                        : 'text-gray-300'
                    }`}
                    viewBox="0 0 20 20"
                  >
                    <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                  </svg>
                ))}
              </div>
              <span className="text-sm text-gray-600">
                {product.rating.average.toFixed(1)} ({product.rating.count} ratings, {product.review_count} reviews)
              </span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-center gap-4">
            <span className="text-3xl font-bold">{formatPrice(currentPrice, currentVariant?.currency)}</span>
            {comparePrice && comparePrice > currentPrice && (
              <>
                <span className="text-xl text-gray-500 line-through">
                  {formatPrice(comparePrice, currentVariant?.currency)}
                </span>
                <span className="bg-red-500 text-white px-2 py-1 rounded text-sm font-semibold">
                  {discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          {/* Variant Selection */}
          {attributeKeys.length > 0 && (
            <div id="variant-selection" className="space-y-4 border-t pt-6">
              {attributeKeys.map(key => {
                const values = getAttributeValues(key);
                const currentValue = currentVariant?.attributes[key] || selectedAttributes[key];
                const isCartVariant = isInCart && cartVariantInfo?.variantId === selectedVariant;

                return (
                  <div key={key}>
                    <label className="block text-sm font-medium mb-2 capitalize">
                      {key}:
                      {currentValue && (
                        <span className="ml-2 text-gray-600">{currentValue}</span>
                      )}
                      {isCartVariant && key === attributeKeys[0] && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          In Cart ({cartVariantInfo.quantity})
                        </span>
                      )}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {values.map(value => {
                        const isSelected = currentValue === value;
                        const variantWithValue = product.variants.find(v => v.attributes[key] === value);
                        const isAvailable = variantWithValue?.in_stock || false;
                        const isCartVariantValue = isCartVariant && isSelected;

                        return (
                          <button
                            key={value}
                            onClick={() => handleAttributeChange(key, value)}
                            disabled={!isAvailable}
                            className={`relative px-4 py-2 border-2 rounded-md text-sm font-medium transition-all ${
                              isSelected
                                ? isCartVariantValue
                                  ? 'border-green-600 bg-green-50 text-green-700 ring-2 ring-green-200'
                                  : 'border-blue-600 bg-blue-50 text-blue-600'
                                : isAvailable
                                ? 'border-gray-300 hover:border-gray-400'
                                : 'border-gray-200 text-gray-400 cursor-not-allowed opacity-50'
                            }`}
                          >
                            {value}
                            {isCartVariantValue && (
                              <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                ✓
                              </span>
                            )}
                            {!isAvailable && ' (Out of Stock)'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Stock Status */}
          <div>
            {currentVariant?.in_stock ? (
              <p className="text-green-600 font-medium">
                ✓ In Stock
                {currentVariant.available_quantity > 0 && (
                  <span className="ml-2 text-sm text-gray-600">
                    ({currentVariant.available_quantity} available)
                  </span>
                )}
              </p>
            ) : (
              <p className="text-red-600 font-medium">✗ Out of Stock</p>
            )}
          </div>

          {/* Selected Variant Summary */}
          {currentVariant && attributeKeys.length > 0 && (
            <div className={`border rounded-lg p-4 ${
              isInCart && cartVariantInfo?.variantId === selectedVariant
                ? 'bg-green-50 border-green-200'
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <p className={`text-sm font-medium ${
                  isInCart && cartVariantInfo?.variantId === selectedVariant
                    ? 'text-green-900'
                    : 'text-blue-900'
                }`}>
                  Selected:
                </p>
                {isInCart && cartVariantInfo?.variantId === selectedVariant && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-600 text-white">
                    {cartVariantInfo.quantity} in Cart
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(currentVariant.attributes).map(([key, value]) => (
                  <span
                    key={key}
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      isInCart && cartVariantInfo?.variantId === selectedVariant
                        ? 'bg-green-100 text-green-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {key}: {value}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quantity Selector */}
          <div className="space-y-2">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white">Quantity</label>
              <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  const newQty = Math.max(1, quantity - 1);
                  setQuantity(newQty);
                  setQuantityInput(String(newQty));
                  setQuantityWarning(null);
                }}
                disabled={quantity <= 1}
                  className="w-12 h-12 border-2 border-gray-300 dark:border-white/20 rounded-xl flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/10 hover:border-gray-400 dark:hover:border-white/30 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-300 dark:disabled:hover:border-white/20 transition-all duration-200 text-gray-700 dark:text-white font-bold text-xl shadow-sm hover:shadow-md"
                  aria-label="Decrease quantity"
              >
                  −
              </button>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={quantityInput}
                  onFocus={(e) => {
                    e.target.select();
                    setQuantityWarning(null);
                  }}
                  onChange={(e) => {
                    const newValue = e.target.value;
                      // If empty, set to 1 immediately
                    if (newValue === '') {
                      setQuantityInput('');
                        setQuantity(1); // Keep quantity at 1 when input is empty
                      setQuantityWarning(null);
                      return;
                    }
                    // Only allow numeric input
                    if (/^\d+$/.test(newValue)) {
                      const numValue = parseInt(newValue, 10);
                      if (!isNaN(numValue)) {
                        const max = currentVariant?.available_quantity || 999;
                        
                          // If exceeds max, immediately clamp to max
                        if (numValue > max) {
                            setQuantityInput(String(max));
                            setQuantity(max);
                          setQuantityWarning(`Only ${max} ${max === 1 ? 'item is' : 'items are'} available`);
                            // Show toast notification
                            toast.warning(`Maximum available quantity is ${max}`);
                        } else if (numValue < 1) {
                            setQuantityInput('1');
                          setQuantity(1);
                            setQuantityWarning('Minimum quantity is 1');
                        } else {
                            setQuantityInput(newValue);
                            setQuantity(numValue); // Update quantity state immediately
                          setQuantityWarning(null);
                        }
                      }
                    }
                  }}
                  onBlur={(e) => {
                    // Ensure value is valid when input loses focus
                      const value = e.target.value.trim();
                      if (value === '' || isNaN(parseInt(value, 10)) || parseInt(value, 10) < 1) {
                      setQuantityInput('1');
                      setQuantity(1);
                      setQuantityWarning(null);
                    } else {
                        const numValue = parseInt(value, 10);
                      const max = currentVariant?.available_quantity || 999;
                        if (numValue > max) {
                        setQuantityInput(String(max));
                        setQuantity(max);
                        setQuantityWarning(null);
                      } else {
                          setQuantityInput(String(numValue));
                          setQuantity(numValue);
                        setQuantityWarning(null);
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    // Allow backspace, delete, arrow keys, tab, enter
                    if (!/[0-9]/.test(e.key) && 
                        !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key)) {
                      e.preventDefault();
                    }
                    
                    // Prevent entering if already at max and trying to type more
                    if (/[0-9]/.test(e.key)) {
                      const max = currentVariant?.available_quantity || 999;
                      const currentValue = parseInt(quantityInput || '0', 10);
                      const newValue = parseInt((quantityInput || '') + e.key, 10);
                      if (newValue > max && currentValue < max) {
                        e.preventDefault();
                          setQuantityInput(String(max));
                          setQuantity(max);
                        setQuantityWarning(`Maximum available quantity is ${max}`);
                        toast.warning(`Only ${max} ${max === 1 ? 'item is' : 'items are'} available`);
                      }
                    }
                  }}
                    className={`w-24 h-12 border-2 rounded-xl text-center font-bold text-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-200 ${
                    quantityWarning
                        ? 'border-red-500 dark:border-red-400 focus:ring-red-500 dark:focus:ring-red-400 focus:border-red-500 dark:focus:border-red-400 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-200'
                        : 'border-gray-300 dark:border-white/20 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400 bg-white dark:bg-white/5 text-gray-900 dark:text-white shadow-sm'
                  }`}
                    aria-label="Quantity"
                />
              </div>
              <button
                onClick={() => {
                  const max = currentVariant?.available_quantity || 999;
                  if (quantity >= max) {
                    toast.warning(`Maximum available quantity is ${max}`);
                    return;
                  }
                  const newQty = Math.min(max, quantity + 1);
                  setQuantity(newQty);
                  setQuantityInput(String(newQty));
                  setQuantityWarning(null);
                }}
                disabled={quantity >= (currentVariant?.available_quantity || 999)}
                  className="w-12 h-12 border-2 border-gray-300 dark:border-white/20 rounded-xl flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/10 hover:border-gray-400 dark:hover:border-white/30 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-300 dark:disabled:hover:border-white/20 transition-all duration-200 text-gray-700 dark:text-white font-bold text-xl shadow-sm hover:shadow-md"
                  aria-label="Increase quantity"
              >
                +
              </button>
              {currentVariant?.available_quantity && (
                  <span className={`text-sm ml-3 font-medium ${
                  quantity > currentVariant.available_quantity 
                      ? 'text-red-600 dark:text-red-400' 
                      : 'text-gray-500 dark:text-gray-400'
                }`}>
                    {currentVariant.available_quantity} available
                </span>
              )}
            </div>
            {quantityWarning && (
                <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-400 dark:border-amber-500 rounded-lg shadow-sm">
                  <p className="text-sm text-amber-800 dark:text-amber-200 flex items-center gap-2.5 font-medium">
                    <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  <span>{quantityWarning}</span>
                </p>
              </div>
            )}
            </div>
          </div>

          {/* Add to Cart */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={handleAddToCart}
              disabled={!currentVariant?.in_stock || isAddingToCart || addedToCart || !currentVariant || authLoading}
              className={`flex-1 px-6 py-4 rounded-xl font-bold text-base transition-all duration-300 shadow-lg hover:shadow-xl active:scale-[0.98] disabled:shadow-none disabled:active:scale-100 ${
                addedToCart
                  ? 'bg-green-600 dark:bg-green-500 text-white cursor-default hover:bg-green-700 dark:hover:bg-green-600'
                  : isAddingToCart
                  ? 'bg-blue-500 dark:bg-blue-600 text-white cursor-wait'
                  : currentVariant?.in_stock
                  ? 'bg-blue-600 dark:bg-blue-500 text-white hover:bg-blue-700 dark:hover:bg-blue-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed'
                  : 'bg-gray-400 dark:bg-gray-600 text-white cursor-not-allowed'
              }`}
            >
              {addedToCart ? (
                <span className="flex items-center justify-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5" />
                  Added to Cart!
                </span>
              ) : isAddingToCart ? (
                <span className="flex items-center justify-center gap-2.5">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Adding...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Add to Cart{quantity > 1 ? ` (${quantity})` : ''}
                </span>
              )}
            </button>
            <button className="px-6 py-4 border-2 border-gray-300 dark:border-white/20 rounded-xl font-bold text-base text-gray-700 dark:text-white bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 hover:border-gray-400 dark:hover:border-white/30 active:scale-[0.98] transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              Wishlist
            </button>
          </div>
          
          {/* Success Message */}
          {addedToCart && lastAddedItem && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800 font-medium">
                ✓ {lastAddedItem.name} added to cart
              </p>
              {lastAddedItem.variant !== 'Default' && (
                <p className="text-xs text-green-600 mt-1">
                  Variant: {lastAddedItem.variant}
                </p>
              )}
            </div>
          )}

          {/* Description */}
          {product.description && (
            <div className="border-t pt-6">
              <h2 className="text-lg font-semibold mb-2">Description</h2>
              <p className="text-gray-700 whitespace-pre-line">{product.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      {product.reviews && product.reviews.length > 0 && (
        <ReviewsSection productId={product.id} initialReviews={product.reviews} totalReviewCount={product.review_count} />
      )}

      {/* Related Products */}
      <div className="border-t pt-12 mt-12">
        <h2 className="text-2xl font-bold mb-6">You May Also Like</h2>
        <RelatedProductsSection productId={product.id} />
      </div>
    </div>
  );
}

// Reviews Section Component
function ReviewsSection({ 
  productId, 
  initialReviews, 
  totalReviewCount 
}: { 
  productId: string;
  initialReviews: Array<{
    id: string;
    user: {
      name: string;
      image?: string;
    } | null;
    rating: number;
    title?: string;
    comment?: string;
    helpful_count: number;
    created_at: string;
    media: Array<{
      id: string;
      s3_key: string;
      url?: string;
      media_type: string;
    }>;
  }>;
  totalReviewCount: number;
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [showAll, setShowAll] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | null>(null);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, { hasVoted: boolean; isHelpful: boolean | null; count: number }>>({});

  const reviewsPerPage = 10;
  const initialDisplayCount = 5;

  // Load helpful vote status for displayed reviews
  useEffect(() => {
    const loadHelpfulStatus = async () => {
      const voteStatuses: Record<string, { hasVoted: boolean; isHelpful: boolean | null; count: number }> = {};
      
      for (const review of reviews) {
        try {
          const response = await fetch(`/api/reviews/${review.id}/helpful`);
          if (response.ok) {
            const data = await response.json();
            voteStatuses[review.id] = {
              hasVoted: data.hasVoted,
              isHelpful: data.isHelpful,
              count: review.helpful_count
            };
          } else {
            voteStatuses[review.id] = {
              hasVoted: false,
              isHelpful: null,
              count: review.helpful_count
            };
          }
        } catch (error) {
          voteStatuses[review.id] = {
            hasVoted: false,
            isHelpful: null,
            count: review.helpful_count
          };
        }
      }
      
      setHelpfulVotes(voteStatuses);
    };

    loadHelpfulStatus();
  }, [reviews]);

  const handleViewAll = async () => {
    setShowAll(true);
    setLoading(true);
    
    try {
      const response = await fetch(`/api/reviews?productId=${productId}&page=1&limit=${reviewsPerPage}`);
      if (response.ok) {
        const data = await response.json();
        setReviews(data.reviews || []);
        setPagination(data.pagination);
        setCurrentPage(1);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = async (page: number) => {
    setLoading(true);
    setCurrentPage(page);
    
    try {
      const response = await fetch(`/api/reviews?productId=${productId}&page=${page}&limit=${reviewsPerPage}`);
      if (response.ok) {
        const data = await response.json();
        setReviews(data.reviews || []);
        setPagination(data.pagination);
        // Scroll to top of reviews section
        window.scrollTo({ top: document.getElementById('reviews-section')?.offsetTop || 0, behavior: 'smooth' });
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleHelpfulClick = async (reviewId: string) => {
    const currentVote = helpfulVotes[reviewId];
    const isCurrentlyHelpful = currentVote?.isHelpful === true;
    
    try {
      const response = await fetch(`/api/reviews/${reviewId}/helpful`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ isHelpful: !isCurrentlyHelpful }),
      });

      if (response.ok) {
        const data = await response.json();
        setHelpfulVotes(prev => ({
          ...prev,
          [reviewId]: {
            hasVoted: data.hasVoted,
            isHelpful: data.isHelpful,
            count: data.helpfulCount
          }
        }));
        
        // Update the review in the list
        setReviews(prev => prev.map(r => 
          r.id === reviewId 
            ? { ...r, helpful_count: data.helpfulCount }
            : r
        ));
      } else if (response.status === 401) {
        toast.warning('Please sign in to mark reviews as helpful');
      } else {
        toast.error('Failed to update helpful vote');
      }
    } catch (error) {
      console.error('Error voting on review:', error);
      toast.error('Failed to update helpful vote');
    }
  };

  const displayedReviews = showAll ? reviews : reviews.slice(0, initialDisplayCount);
  const hasMoreReviews = !showAll && (reviews.length > initialDisplayCount || totalReviewCount > initialDisplayCount);
  const needsPagination = showAll && pagination && pagination.totalPages > 1;

  return (
    <div id="reviews-section" className="border-t pt-12 mt-12">
      <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>
      
      {loading && reviews.length === 0 ? (
        <div className="text-center py-8">Loading reviews...</div>
      ) : (
        <>
          <div className="space-y-6">
            {displayedReviews.map(review => {
              const voteStatus = helpfulVotes[review.id] || {
                hasVoted: false,
                isHelpful: null,
                count: review.helpful_count
              };
              const isHelpful = voteStatus.isHelpful === true;
              
              return (
                <div key={review.id} className="border-b pb-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                      {review.user?.image ? (
                        <Image
                          src={review.user.image}
                          alt={review.user?.name || 'User'}
                          width={40}
                          height={40}
                          className="rounded-full"
                        />
                      ) : (
                        <span className="text-gray-600">{(review.user?.name || 'Anonymous')[0]}</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="font-medium">{review.user?.name || 'Anonymous'}</span>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <svg
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.rating
                                  ? 'text-yellow-400 fill-current'
                                  : 'text-gray-300'
                              }`}
                              viewBox="0 0 20 20"
                            >
                              <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                            </svg>
                          ))}
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.title && (
                        <h3 className="font-semibold mb-1">{review.title}</h3>
                      )}
                      {review.comment && (
                        <p className="text-gray-700 mb-2">{review.comment}</p>
                      )}
                      {review.media && review.media.length > 0 && (
                        <div className="flex gap-2 mt-2">
                          {review.media.map(media => (
                            <div key={media.id} className="w-20 h-20 rounded overflow-hidden">
                              {media.url && (
                                <Image
                                  src={media.url}
                                  alt="Review media"
                                  width={80}
                                  height={80}
                                  className="object-cover"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <button
                          onClick={() => handleHelpfulClick(review.id)}
                          className={`hover:text-gray-700 transition-colors ${
                            isHelpful ? 'text-blue-600 font-medium' : ''
                          }`}
                        >
                          Helpful ({voteStatus.count})
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* View All Reviews Button */}
          {hasMoreReviews && (
            <div className="mt-6 text-center">
              <button
                onClick={handleViewAll}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                View All Reviews ({totalReviewCount})
              </button>
            </div>
          )}

          {/* Pagination */}
          {showAll && pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1 || loading}
                className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-4 py-2 text-sm text-gray-600">
                Page {currentPage} of {pagination.totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === pagination.totalPages || loading}
                className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Related Products Component
function RelatedProductsSection({ productId }: { productId: string }) {
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRelated = async () => {
      try {
        const response = await fetch(`/api/products/${productId}/related?limit=4`);
        if (response.ok) {
          const data = await response.json();
          setRelatedProducts(data.products || []);
        }
      } catch (error) {
        console.error('Error fetching related products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRelated();
  }, [productId]);

  if (loading) {
    return <div className="text-center py-8">Loading related products...</div>;
  }

  if (relatedProducts.length === 0) {
    return null;
  }

  return <ProductGrid products={relatedProducts} columns={4} />;
}

