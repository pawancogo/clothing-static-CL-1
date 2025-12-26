/**
 * Product Listing Page
 * Uses the new enhanced API with filters and pagination
 */

import { Suspense } from 'react';
import { ProductListingClient } from '@/components/product-listing-client';

export const metadata = {
  title: 'Products',
  description: 'Browse our complete product catalog'
};

export default function ProductsPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 md:py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">All Products</h1>
        <p className="text-muted-foreground">
          Browse our complete collection
        </p>
      </div>

      <Suspense fallback={<div className="text-center py-12">Loading products...</div>}>
        <ProductListingClient />
      </Suspense>
    </div>
  );
}

