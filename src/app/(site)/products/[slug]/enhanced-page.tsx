/**
 * Enhanced Product Detail Page
 * Uses the new API with 360° views, variants, and reviews
 * 
 * This is an example of how to use the enhanced API
 * Replace the existing page.tsx with this implementation
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ProductDetailClient } from '@/components/product-detail-client';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  
  try {
    // Fetch product for metadata
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/products?slug=${slug}&limit=1`, {
      cache: 'no-store'
    });
    
    if (response.ok) {
      const data = await response.json();
      const product = data.products?.[0];
      
      if (product) {
        return {
          title: product.name,
          description: product.short_description || product.description || '',
          openGraph: {
            images: product.image?.url ? [product.image.url] : [],
          },
        };
      }
    }
  } catch (error) {
    console.error('Error generating metadata:', error);
  }

  return { title: 'Product Not Found' };
}

export default async function EnhancedProductPage({ params }: PageProps) {
  const { slug } = await params;

  // Fetch product data
  let product;
  try {
    // First, get product ID from slug
    const listResponse = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/products?slug=${slug}&limit=1`,
      { cache: 'no-store' }
    );

    if (!listResponse.ok) {
      notFound();
    }

    const listData = await listResponse.json();
    const productFromList = listData.products?.[0];

    if (!productFromList) {
      notFound();
    }

    // Then fetch full product detail
    const detailResponse = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/products/${productFromList.id}`,
      { cache: 'no-store' }
    );

    if (!detailResponse.ok) {
      notFound();
    }

    product = await detailResponse.json();
  } catch (error) {
    console.error('Error fetching product:', error);
    notFound();
  }

  return <ProductDetailClient product={product} />;
}

