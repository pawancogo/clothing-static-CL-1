'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ReviewsTable } from './ReviewsTable';

interface Review {
  id: string;
  product: {
    id: string;
    name: string | null;
    slug: string | null;
  };
  user: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
  rating: number;
  title: string | null;
  comment: string | null;
  status: string;
  helpfulCount: number;
  verifiedPurchase: boolean;
  isAnonymous: boolean;
  mediaCount: number;
  createdAt: string;
}

interface ReviewsPageClientProps {
  initialReviews: Review[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function ReviewsPageClient({
  initialReviews,
  pagination,
}: ReviewsPageClientProps) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);

  const handleStatusChange = async (reviewId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update review status');
      }

      // Update local state
      setReviews((prev) =>
        prev.map((review) =>
          review.id === reviewId ? { ...review, status: newStatus } : review
        )
      );

      // Refresh the page to get updated data
      router.refresh();
    } catch (error: any) {
      console.error('Error updating review status:', error);
      alert(error.message || 'Failed to update review status');
      throw error;
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete review');
      }

      // Remove from local state
      setReviews((prev) => prev.filter((review) => review.id !== reviewId));

      // Refresh the page to get updated data
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting review:', error);
      alert(error.message || 'Failed to delete review');
      throw error;
    }
  };

  return (
    <ReviewsTable
      reviews={reviews}
      onStatusChange={handleStatusChange}
      onDelete={handleDelete}
    />
  );
}

