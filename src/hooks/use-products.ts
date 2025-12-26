/**
 * Custom hook for product data fetching
 * Provides loading states, error handling, and data management
 */

import { useState, useEffect, useCallback } from 'react';
import { fetchProducts, fetchProductDetail, fetchRelatedProducts } from '@/lib/api-client';

export function useProducts(params: {
  q?: string;
  category?: string;
  filters?: Record<string, any>;
  page?: number;
  limit?: number;
  sort?: string;
}) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await fetchProducts(params);
    
    if (response.error) {
      setError(response.error);
      setProducts([]);
    } else if (response.data) {
      setProducts(response.data.products || []);
      setPagination(response.data.pagination || pagination);
    }

    setLoading(false);
  }, [params.q, params.category, JSON.stringify(params.filters), params.page, params.limit, params.sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return {
    products,
    loading,
    error,
    pagination,
    refetch: loadProducts
  };
}

export function useProductDetail(productId: string | null) {
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setProduct(null);
      setLoading(false);
      return;
    }

    const loadProduct = async () => {
      setLoading(true);
      setError(null);

      const response = await fetchProductDetail(productId);
      
      if (response.error) {
        setError(response.error);
        setProduct(null);
      } else if (response.data) {
        setProduct(response.data);
      }

      setLoading(false);
    };

    loadProduct();
  }, [productId]);

  return { product, loading, error };
}

export function useRelatedProducts(productId: string | null, limit: number = 8) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setProducts([]);
      setLoading(false);
      return;
    }

    const loadRelated = async () => {
      setLoading(true);
      setError(null);

      const response = await fetchRelatedProducts(productId, limit);
      
      if (response.error) {
        setError(response.error);
        setProducts([]);
      } else if (response.data) {
        setProducts(response.data.products || []);
      }

      setLoading(false);
    };

    loadRelated();
  }, [productId, limit]);

  return { products, loading, error };
}


