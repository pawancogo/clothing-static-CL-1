import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db/prisma';
import {
  Star,
  CheckCircle,
  XCircle,
  Flag,
  User,
  Package,
  Image as ImageIcon,
  ArrowLeft,
  Calendar,
  MessageSquare,
} from 'lucide-react';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getReview(id: string) {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/admin/reviews/${id}`,
      {
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error('Failed to fetch review');
    }

    return response.json();
  } catch (error) {
    console.error('Error fetching review:', error);
    return null;
  }
}

export default async function AdminReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const review = await getReview(id);

  if (!review) {
    notFound();
  }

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
        className={`h-5 w-5 ${
          i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/admin/reviews"
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-indigo-600 mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Reviews
          </Link>
          <h1 className="text-3xl font-semibold text-gray-900">Review Details</h1>
          <p className="mt-1 text-sm text-gray-600">Review ID: {review.id}</p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium ${getStatusBadge(
            review.status
          )}`}
        >
          {review.status}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Review Content */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {renderStars(review.rating)}
                </div>
                <span className="text-sm text-gray-600">({review.rating}/5)</span>
              </div>
              {review.verifiedPurchase && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-800">
                  <CheckCircle className="h-3 w-3" />
                  Verified Purchase
                </span>
              )}
            </div>

            {review.title && (
              <h2 className="text-xl font-semibold text-gray-900 mb-3">{review.title}</h2>
            )}

            {review.comment && (
              <div className="prose max-w-none">
                <p className="text-gray-700 whitespace-pre-wrap">{review.comment}</p>
              </div>
            )}

            {!review.title && !review.comment && (
              <p className="text-gray-400 italic">No review content</p>
            )}

            {/* Media */}
            {review.media && review.media.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Media ({review.media.length})
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {review.media.map((media: any, index: number) => (
                    <div
                      key={media.id || index}
                      className="relative aspect-square rounded-lg border border-gray-200 bg-gray-100 overflow-hidden"
                    >
                      {media.url ? (
                        <img
                          src={media.url}
                          alt={`Review media ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-gray-400">
                          <ImageIcon className="h-8 w-8" />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs px-2 py-1">
                        {media.media_type}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Moderation Info */}
          {review.moderationNotes && (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Moderation Notes</h3>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {review.moderationNotes}
              </p>
              {review.moderatedAt && (
                <p className="mt-2 text-xs text-gray-500">
                  Moderated on {new Date(review.moderatedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}

          {/* Flags */}
          {review.flags && review.flags.length > 0 && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-orange-900 mb-3 flex items-center gap-2">
                <Flag className="h-4 w-4" />
                Flags ({review.flags.length})
              </h3>
              <div className="space-y-2">
                {review.flags.map((flag: any) => (
                  <div
                    key={flag.id}
                    className="rounded-lg border border-orange-200 bg-white p-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          Flagged by: {flag.userId}
                        </p>
                        {flag.reason && (
                          <p className="text-sm text-gray-600 mt-1">{flag.reason}</p>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(flag.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Product Info */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Product
            </h3>
            <div className="space-y-2">
              <div>
                <p className="text-xs text-gray-500">Product Name</p>
                <Link
                  href={`/admin/products/${review.product.id}`}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  {review.product.name || 'Unnamed Product'}
                </Link>
              </div>
              {review.variant && (
                <div>
                  <p className="text-xs text-gray-500">Variant SKU</p>
                  <p className="text-sm font-medium text-gray-900">{review.variant.sku}</p>
                </div>
              )}
            </div>
          </div>

          {/* User Info */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="h-4 w-4" />
              Reviewer
            </h3>
            {review.isAnonymous ? (
              <p className="text-sm text-gray-500 italic">Anonymous Review</p>
            ) : review.user ? (
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-gray-500">Name</p>
                  <p className="text-sm font-medium text-gray-900">
                    {review.user.name || 'Unknown'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm text-gray-600">{review.user.email}</p>
                </div>
                <Link
                  href={`/admin/users/${review.user.id}`}
                  className="inline-block mt-2 text-xs text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  View User Profile →
                </Link>
              </div>
            ) : (
              <p className="text-sm text-gray-400">User not found</p>
            )}
          </div>

          {/* Stats */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Statistics
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500">Helpful Votes</p>
                <p className="text-lg font-semibold text-gray-900">
                  {review.helpfulCount || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Created</p>
                <p className="text-sm text-gray-900">
                  {new Date(review.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Last Updated</p>
                <p className="text-sm text-gray-900">
                  {new Date(review.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

