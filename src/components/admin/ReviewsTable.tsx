'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  CheckCircle,
  XCircle,
  Flag,
  Trash2,
  Star,
  Image as ImageIcon,
  User,
  Package,
} from 'lucide-react';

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

interface ReviewsTableProps {
  reviews: Review[];
  onStatusChange: (reviewId: string, newStatus: string) => Promise<void>;
  onDelete: (reviewId: string) => Promise<void>;
}

export function ReviewsTable({
  reviews,
  onStatusChange,
  onDelete,
}: ReviewsTableProps) {
  const [processing, setProcessing] = useState<string | null>(null);

  const handleStatusChange = async (reviewId: string, newStatus: string) => {
    setProcessing(reviewId);
    try {
      await onStatusChange(reviewId, newStatus);
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
      return;
    }
    setProcessing(reviewId);
    try {
      await onDelete(reviewId);
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      approved: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200',
      flagged: 'bg-orange-100 text-orange-800 border-orange-200',
    };
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Review
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Product
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              User
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Rating
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Status
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Date
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {reviews.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-500">
                No reviews found
              </td>
            </tr>
          ) : (
            reviews.map((review) => (
              <tr
                key={review.id}
                className="hover:bg-gray-50 transition-colors"
              >
                <td className="px-4 py-4">
                  <div className="max-w-xs">
                    {review.title && (
                      <div className="font-medium text-gray-900 truncate">
                        {review.title}
                      </div>
                    )}
                    {review.comment && (
                      <div className="text-sm text-gray-600 line-clamp-2 mt-1">
                        {review.comment}
                      </div>
                    )}
                    {!review.title && !review.comment && (
                      <span className="text-sm text-gray-400 italic">No content</span>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      {review.mediaCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                          <ImageIcon className="h-3 w-3" />
                          {review.mediaCount}
                        </span>
                      )}
                      {review.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                      {review.helpfulCount > 0 && (
                        <span className="text-xs text-gray-500">
                          {review.helpfulCount} helpful
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  {review.product.slug ? (
                    <Link
                      href={`/admin/products/${review.product.id}`}
                      className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      {review.product.name || 'Unnamed Product'}
                    </Link>
                  ) : (
                    <span className="text-sm text-gray-900">
                      {review.product.name || 'Unnamed Product'}
                    </span>
                  )}
                </td>
                <td className="px-4 py-4">
                  {review.isAnonymous ? (
                    <span className="text-sm text-gray-500 italic">Anonymous</span>
                  ) : review.user ? (
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {review.user.name || 'Unknown'}
                      </div>
                      <div className="text-xs text-gray-500">{review.user.email}</div>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Unknown</span>
                  )}
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-1">
                    {renderStars(review.rating)}
                    <span className="ml-1 text-sm text-gray-600">({review.rating})</span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadge(
                      review.status
                    )}`}
                  >
                    {review.status}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  {new Date(review.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/admin/reviews/${review.id}`}
                      className="p-1.5 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                      title="View details"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    {review.status !== 'approved' && (
                      <button
                        onClick={() => handleStatusChange(review.id, 'approved')}
                        disabled={processing === review.id}
                        className="p-1.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                        title="Approve"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                    )}
                    {review.status !== 'rejected' && (
                      <button
                        onClick={() => handleStatusChange(review.id, 'rejected')}
                        disabled={processing === review.id}
                        className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                        title="Reject"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    )}
                    {review.status !== 'flagged' && (
                      <button
                        onClick={() => handleStatusChange(review.id, 'flagged')}
                        disabled={processing === review.id}
                        className="p-1.5 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors disabled:opacity-50"
                        title="Flag"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(review.id)}
                      disabled={processing === review.id}
                      className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

