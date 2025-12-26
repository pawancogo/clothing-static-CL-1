'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface QuickViewModalProps {
  productId: string;
  onClose: () => void;
}

interface QuickViewData {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: {
    id: string;
    s3_key: string;
    url?: string;
    alt_text?: string;
    thumbnail_key?: string;
    medium_key?: string;
  } | null;
  gallery: Array<{
    id: string;
    s3_key: string;
    url?: string;
    alt_text?: string;
    thumbnail_key?: string;
    medium_key?: string;
  }>;
  price: {
    min: number;
    max: number;
    currency: string;
  };
  variants: Array<{
    id: string;
    sku: string;
    price: number;
    base_price: number;
    compare_price?: number | null;
    currency: string;
    in_stock: boolean;
    available_quantity: number;
    attributes: Record<string, string>;
  }>;
  variant_options: Record<string, string[]>;
  rating: {
    average: number | null;
    count: number;
  };
  review_count: number;
  in_stock: boolean;
  url: string;
}

export function QuickViewModal({ productId, onClose }: QuickViewModalProps) {
  const [data, setData] = useState<QuickViewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchQuickView = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/products/${productId}/quick-view`);
        
        // Try to parse JSON response
        let data;
        try {
          data = await response.json();
        } catch (parseError) {
          throw new Error(`Failed to parse response (${response.status})`);
        }
        
        if (!response.ok) {
          const errorMessage = (data && typeof data === 'object' && 'error' in data) 
            ? data.error 
            : `Failed to load product (${response.status})`;
          throw new Error(errorMessage);
        }
        
        if (!data || !data.id) {
          throw new Error('Invalid product data received');
        }
        
        setData(data);
        
        // Select first variant by default
        if (data.variants && data.variants.length > 0) {
          setSelectedVariant(data.variants[0].id);
          setSelectedAttributes(data.variants[0].attributes || {});
        }
      } catch (err) {
        console.error('Quick view fetch error:', err);
        setError(err instanceof Error ? err.message : 'Failed to load product');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchQuickView();
    }
  }, [productId]);

  // Find variant based on selected attributes
  useEffect(() => {
    if (!data) return;

    const matchingVariant = data.variants.find(variant => {
      return Object.keys(selectedAttributes).every(
        key => variant.attributes[key] === selectedAttributes[key]
      );
    });

    if (matchingVariant) {
      setSelectedVariant(matchingVariant.id);
    }
  }, [selectedAttributes, data]);

  const currentVariant = data?.variants.find(v => v.id === selectedVariant);
  const imageUrl = data?.image?.url || 
    (data?.image?.s3_key ? `/api/images/${data.image.s3_key}` : null) ||
    (data?.image?.medium_key ? `/api/images/${data.image.medium_key}` : null);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading product...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
        <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
          <div className="text-center">
            <p className="text-red-600 mb-4">{error || 'Product not found'}</p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          {/* Image */}
          <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={data.image?.alt_text || data.name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-gray-400">No Image</span>
              </div>
            )}
            {/* Rating overlay on image */}
            {data.rating.average && (
              <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-md px-2 py-1 flex items-center gap-1.5 shadow-md">
                <svg
                  className="w-3.5 h-3.5 text-yellow-400 fill-current"
                  viewBox="0 0 20 20"
                >
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                </svg>
                <span className="text-xs font-semibold text-gray-700">
                  {data.rating.average.toFixed(1)}
                </span>
                {data.rating.count > 0 && (
                  <span className="text-xs text-gray-500">({data.rating.count})</span>
                )}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold mb-2">{data.name}</h2>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Price */}
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold">
                ₹{currentVariant?.price.toLocaleString('en-IN') || data.price.min.toLocaleString('en-IN')}
              </span>
              {currentVariant?.compare_price && currentVariant.compare_price > currentVariant.price && (
                <>
                  <span className="text-lg text-gray-500 line-through">
                    ₹{currentVariant.compare_price.toLocaleString('en-IN')}
                  </span>
                  <span className="bg-red-500 text-white px-2 py-1 rounded text-sm">
                    {Math.round(((currentVariant.compare_price - currentVariant.price) / currentVariant.compare_price) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Variant Options */}
            {Object.keys(data.variant_options).length > 0 && (
              <div className="space-y-3">
                {Object.entries(data.variant_options).map(([key, values]) => (
                  <div key={key}>
                    <label className="block text-sm font-medium mb-2 capitalize">
                      {key}:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {values.map((value) => (
                        <button
                          key={value}
                          onClick={() => {
                            setSelectedAttributes(prev => ({
                              ...prev,
                              [key]: value
                            }));
                          }}
                          className={`px-4 py-2 border rounded-md text-sm transition-colors ${
                            selectedAttributes[key] === value
                              ? 'border-blue-600 bg-blue-50 text-blue-600'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Stock Status */}
            <div>
              {currentVariant?.in_stock ? (
                <p className="text-green-600 font-medium">
                  In Stock {currentVariant.available_quantity > 0 && `(${currentVariant.available_quantity} available)`}
                </p>
              ) : (
                <p className="text-red-600 font-medium">Out of Stock</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Link
                href={data.url}
                className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-md font-medium hover:bg-blue-700 text-center"
              >
                View Full Details
              </Link>
              {currentVariant?.in_stock && (
                <button
                  className="flex-1 bg-gray-900 text-white px-6 py-3 rounded-md font-medium hover:bg-gray-800"
                  onClick={() => {
                    // TODO: Add to cart logic
                    console.log('Add to cart:', currentVariant?.id);
                  }}
                >
                  Add to Cart
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

