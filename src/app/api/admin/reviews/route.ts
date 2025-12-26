/**
 * Admin API Routes for Review Management
 * 
 * GET /api/admin/reviews - List all reviews with filtering and pagination
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest } from '@/lib/auth/jwt';
import { verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin permissions
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requesterIsAdmin =
      userHasAdminRole(payload.roles) || (await isAdmin(payload.userId));

    if (!requesterIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10) || 1, 1);
    const pageSize = Math.min(parseInt(searchParams.get('limit') || '20', 10) || 20, 100);
    const skip = (page - 1) * pageSize;

    // Filters
    const status = searchParams.get('status'); // 'pending', 'approved', 'rejected', 'flagged'
    const rating = searchParams.get('rating'); // 1-5
    const productId = searchParams.get('productId');
    const userId = searchParams.get('userId');
    const verifiedPurchase = searchParams.get('verifiedPurchase');
    const searchQuery = searchParams.get('q')?.trim();

    // Build WHERE clause
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (status) {
      whereConditions.push(`r.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (rating) {
      const ratingNum = parseInt(rating, 10);
      if (ratingNum >= 1 && ratingNum <= 5) {
        whereConditions.push(`r.rating = $${paramIndex}`);
        params.push(ratingNum);
        paramIndex++;
      }
    }

    if (productId) {
      whereConditions.push(`r.product_id = $${paramIndex}::uuid`);
      params.push(productId);
      paramIndex++;
    }

    if (userId) {
      whereConditions.push(`r.user_id = $${paramIndex}::uuid`);
      params.push(userId);
      paramIndex++;
    }

    if (verifiedPurchase === 'true') {
      whereConditions.push(`r.verified_purchase = true`);
    } else if (verifiedPurchase === 'false') {
      whereConditions.push(`r.verified_purchase = false`);
    }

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

    return NextResponse.json({
      reviews: transformedReviews,
      pagination: {
        page,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/admin/reviews:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

