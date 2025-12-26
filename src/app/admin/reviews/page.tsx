import { Suspense } from 'react';
import { prisma } from '@/lib/db/prisma';
import { ReviewsPageClient } from '@/components/admin/ReviewsPageClient';
import { CommonFilters } from '@/components/admin/CommonFilters';
import { Pagination } from '@/components/admin/Pagination';
import { Star, MessageSquare, CheckCircle, XCircle, Flag } from 'lucide-react';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

const PER_PAGE_OPTIONS = [10, 20, 50, 100];

type SearchParams = {
  q?: string;
  status?: string;
  rating?: string;
  productId?: string;
  userId?: string;
  verifiedPurchase?: string;
  page?: string;
  perPage?: string;
  limit?: string;
};

async function getReviews(searchParams: SearchParams, page: number, perPage: number) {
  const pageSize = Math.max(1, Math.min(perPage, 100));
  const skip = (page - 1) * pageSize;

  // Build WHERE clause
  let whereConditions: string[] = [];
  const params: any[] = [];
  let paramIndex = 1;

  if (searchParams.status) {
    whereConditions.push(`r.status = $${paramIndex}`);
    params.push(searchParams.status);
    paramIndex++;
  }

  if (searchParams.rating) {
    const ratingNum = parseInt(searchParams.rating, 10);
    if (ratingNum >= 1 && ratingNum <= 5) {
      whereConditions.push(`r.rating = $${paramIndex}`);
      params.push(ratingNum);
      paramIndex++;
    }
  }

  if (searchParams.productId) {
    whereConditions.push(`r.product_id = $${paramIndex}::uuid`);
    params.push(searchParams.productId);
    paramIndex++;
  }

  if (searchParams.userId) {
    whereConditions.push(`r.user_id = $${paramIndex}::uuid`);
    params.push(searchParams.userId);
    paramIndex++;
  }

  if (searchParams.verifiedPurchase === 'true') {
    whereConditions.push(`r.verified_purchase = true`);
  } else if (searchParams.verifiedPurchase === 'false') {
    whereConditions.push(`r.verified_purchase = false`);
  }

  if (searchParams.q) {
    const searchQuery = searchParams.q.trim();
    if (searchQuery) {
      whereConditions.push(`(
        r.title ILIKE $${paramIndex} OR 
        r.comment ILIKE $${paramIndex} OR
        p.name ILIKE $${paramIndex} OR
        u.name ILIKE $${paramIndex} OR
        u.email ILIKE $${paramIndex}
      )`);
      params.push(`%${searchQuery}%`);
      paramIndex++;
    }
  }

  const whereClause = whereConditions.length > 0
    ? `WHERE ${whereConditions.join(' AND ')}`
    : '';

  // Fetch reviews with related data
  const reviewsQuery = `
    SELECT 
      r.id,
      r.product_id,
      r.variant_id,
      r.user_id,
      r.rating,
      r.title,
      r.comment,
      r.status,
      r.moderation_notes,
      r.moderated_by,
      r.moderated_at,
      r.helpful_count,
      r.verified_purchase,
      r.is_anonymous,
      r.created_at,
      r.updated_at,
      p.name as product_name,
      p.slug as product_slug,
      u.name as user_name,
      u.email as user_email,
      (SELECT COUNT(*) FROM review_media WHERE review_id = r.id) as media_count
    FROM reviews r
    LEFT JOIN products p ON r.product_id = p.id
    LEFT JOIN users u ON r.user_id = u.id
    ${whereClause}
    ORDER BY r.created_at DESC
    LIMIT $${paramIndex}
    OFFSET $${paramIndex + 1}
  `;

  params.push(pageSize, skip);

  const reviews = await prisma.$queryRawUnsafe<Array<{
    id: string;
    product_id: string;
    variant_id: string | null;
    user_id: string;
    rating: number;
    title: string | null;
    comment: string | null;
    status: string;
    moderation_notes: string | null;
    moderated_by: string | null;
    moderated_at: Date | null;
    helpful_count: number;
    verified_purchase: boolean;
    is_anonymous: boolean;
    created_at: Date;
    updated_at: Date;
    product_name: string | null;
    product_slug: string | null;
    user_name: string | null;
    user_email: string | null;
    media_count: bigint;
  }>>(reviewsQuery, ...params);

  // Count total
  const countQuery = `
    SELECT COUNT(*) as count
    FROM reviews r
    LEFT JOIN products p ON r.product_id = p.id
    LEFT JOIN users u ON r.user_id = u.id
    ${whereClause}
  `;
  const countParams = params.slice(0, -2); // Remove limit and offset
  const countResult = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
    countQuery,
    ...countParams
  );
  const total = Number(countResult[0]?.count || 0);

  // Get review media for all reviews
  const reviewIds = reviews.map(r => r.id);
  const media = reviewIds.length > 0
    ? await prisma.$queryRaw<Array<{
        review_id: string;
        s3_key: string;
        url: string | null;
        media_type: string;
        order_index: number;
      }>>`
        SELECT review_id, s3_key, url, media_type, order_index
        FROM review_media
        WHERE review_id = ANY(${reviewIds}::uuid[])
        ORDER BY review_id, order_index
      `
    : [];

  const mediaByReview: Record<string, any[]> = {};
  for (const m of media) {
    if (!mediaByReview[m.review_id]) {
      mediaByReview[m.review_id] = [];
    }
    mediaByReview[m.review_id].push({
      s3_key: m.s3_key,
      url: m.url,
      media_type: m.media_type,
      order_index: m.order_index
    });
  }

  // Transform reviews
  const transformedReviews = reviews.map(review => ({
    id: review.id,
    product: {
      id: review.product_id,
      name: review.product_name,
      slug: review.product_slug,
    },
    variantId: review.variant_id,
    user: review.is_anonymous ? null : {
      id: review.user_id,
      name: review.user_name,
      email: review.user_email,
    },
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    status: review.status,
    moderationNotes: review.moderation_notes,
    moderatedBy: review.moderated_by,
    moderatedAt: review.moderated_at?.toISOString() || null,
    helpfulCount: Number(review.helpful_count || 0),
    verifiedPurchase: review.verified_purchase,
    isAnonymous: review.is_anonymous,
    media: mediaByReview[review.id] || [],
    mediaCount: Number(review.media_count || 0),
    createdAt: review.created_at.toISOString(),
    updatedAt: review.updated_at.toISOString(),
  }));

  return {
    reviews: transformedReviews,
    pagination: {
      page,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

async function getReviewStats() {
  const stats = await prisma.$queryRaw<Array<{
    status: string;
    count: bigint;
  }>>`
    SELECT status, COUNT(*) as count
    FROM reviews
    GROUP BY status
  `;

  const total = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*) as count FROM reviews
  `;

  const avgRating = await prisma.$queryRaw<Array<{ avg: number | null }>>`
    SELECT AVG(rating) as avg FROM reviews WHERE status = 'approved'
  `;

  return {
    total: Number(total[0]?.count || 0),
    avgRating: Number(avgRating[0]?.avg || 0),
    byStatus: stats.reduce((acc, s) => {
      acc[s.status] = Number(s.count);
      return acc;
    }, {} as Record<string, number>),
  };
}

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams = searchParams instanceof Promise
    ? await searchParams
    : (searchParams || {});

  const requestedPage = Math.max(parseInt(resolvedSearchParams.page ?? '1', 10) || 1, 1);
  const parsedPerPage = parseInt(resolvedSearchParams.perPage ?? resolvedSearchParams.limit ?? '', 10);
  const perPage = PER_PAGE_OPTIONS.includes(parsedPerPage) ? parsedPerPage : 20;

  const [data, stats] = await Promise.all([
    getReviews(resolvedSearchParams, requestedPage, perPage),
    getReviewStats(),
  ]);

  const reviews = data.reviews || [];
  const pagination = data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Customer Reviews
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Review Management</h1>
        <p className="mt-1 text-sm text-gray-600">
          Moderate and manage customer product reviews
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2">
              <MessageSquare className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Total Reviews</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-yellow-50 p-2">
              <Star className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Avg Rating</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.avgRating.toFixed(1)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-yellow-50 p-2">
              <MessageSquare className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Pending</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.byStatus.pending || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Approved</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.byStatus.approved || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2">
              <XCircle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Rejected</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.byStatus.rejected || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <CommonFilters
          total={stats.total}
          searchPlaceholder="Search reviews by user, product..."
          showStatusFilter={false}
          resultsPerPage={perPage}
        />
      </div>

      {/* Reviews Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading reviews...</div>}>
          <ReviewsPageClient
            initialReviews={reviews}
            pagination={pagination}
          />
        </Suspense>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          perPage={perPage}
          perPageOptions={PER_PAGE_OPTIONS}
          searchParams={resolvedSearchParams}
          basePath="/admin/reviews"
        />
      )}
    </div>
  );
}

