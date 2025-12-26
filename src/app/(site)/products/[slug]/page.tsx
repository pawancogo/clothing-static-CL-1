import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductDetailClient } from '@/components/product-detail-client';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  // For now we don't pre-generate specific product slugs.
  // Next.js will render product pages on-demand.
  return [];
}

// Helper function to check if a string is a UUID
function isUUID(str: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  
  try {
    let productId: string;
    
    // Check if the parameter is a UUID (product ID) or a slug
    if (isUUID(slug)) {
      productId = slug;
      // Fetch directly by ID
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/products/${productId}`,
        { cache: 'no-store' }
      );

      if (response.ok) {
        const product = await response.json();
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
    } else {
      // It's a slug, fetch by slug first
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/products?slug=${slug}&limit=1`,
        { cache: 'no-store' }
      );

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
    }

    return { title: 'Product Not Found' };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return { title: 'Product Not Found' };
  }
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;

  try {
    let productId: string;
    
    // Check if the parameter is a UUID (product ID) or a slug
    if (isUUID(slug)) {
      // It's a product ID, use it directly
      productId = slug;
    } else {
      // It's a slug, first get product ID from slug
      const listResponse = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/products?slug=${slug}&limit=1`,
        { cache: 'no-store' }
      );

      if (!listResponse.ok) {
        return (
          <div className="container mx-auto px-4 sm:px-6 py-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
              Product not available
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mb-6">
              We couldn&apos;t load this product right now. It may have been removed or the link might be incorrect.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
            >
              Browse all products
            </Link>
          </div>
        );
      }

      const listData = await listResponse.json();
      const productFromList = listData.products?.[0];

      if (!productFromList) {
        return (
          <div className="container mx-auto px-4 sm:px-6 py-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
              Product not found
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mb-6">
              This product doesn&apos;t seem to exist anymore. It may have been removed from our catalog.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
            >
              Back to all products
            </Link>
          </div>
        );
      }

      productId = productFromList.id;
    }

    // Fetch full product detail by ID
    // For server-side fetch, use absolute URL or relative path
    // In Next.js server components, we can use relative URLs which will resolve correctly
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
    const apiUrl = `${baseUrl}/api/products/${productId}`;
    
    let detailResponse;
    try {
      detailResponse = await fetch(apiUrl, { 
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        }
      });
    } catch (fetchError: any) {
      console.error('Fetch error:', fetchError);
      return (
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
            Connection error
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mb-6">
            Could not connect to the server. Please check your connection and try again.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            Browse all products
          </Link>
        </div>
      );
    }

    if (!detailResponse.ok) {
      const errorData = await detailResponse.json().catch(() => ({}));
      console.error('Product detail API error:', {
        status: detailResponse.status,
        statusText: detailResponse.statusText,
        error: errorData,
        productId,
        apiUrl
      });
      
      return (
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
            Product details unavailable
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mb-6">
            {errorData.error || `We found this product, but couldn't load its details (${detailResponse.status}). Please try again later or explore other products.`}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            Browse all products
          </Link>
        </div>
      );
    }

    const product = await detailResponse.json();
    
    if (!product || !product.id) {
      console.error('Invalid product data received:', product);
      return (
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
            Invalid product data
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mb-6">
            The product data received is invalid. Please try again later.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            Browse all products
          </Link>
        </div>
      );
    }
    return <ProductDetailClient product={product} />;
  } catch (error) {
    console.error('Error fetching product:', error);
    return (
      <div className="container mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
          Something went wrong
        </h1>
        <p className="text-sm sm:text-base text-gray-600 mb-6">
          We couldn&apos;t load this product page due to a temporary error. Please try again or browse our catalog.
        </p>
        <Link
          href="/products"
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
        >
          Go to all products
        </Link>
      </div>
    );
  }
}

