/**
 * POST /api/reviews
 * 
 * Create a product review with media upload handling and moderation flag
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';

interface CreateReviewRequest {
  productId: string;
  variantId?: string;
  rating: number;
  title?: string;
  comment?: string;
  verifiedPurchase?: boolean;
  isAnonymous?: boolean;
  media?: Array<{
    s3_key: string;
    url?: string;
    media_type: 'image' | 'video';
    order_index?: number;
  }>;
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body: CreateReviewRequest = await request.json();

    // Validate required fields
    if (!body.productId || !body.rating || body.rating < 1 || body.rating > 5) {
      return NextResponse.json(
        { error: 'Invalid rating (must be 1-5)' },
        { status: 400 }
      );
    }

    // Validate product exists
    const product = await prisma.product.findUnique({
      where: { id: body.productId }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check if user already reviewed this product
    const existingReview = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM reviews
      WHERE product_id = ${body.productId}::uuid
        AND user_id = ${payload.userId}::uuid
      LIMIT 1
    `;

    if (existingReview.length > 0) {
      return NextResponse.json(
        { error: 'You have already reviewed this product' },
        { status: 400 }
      );
    }

    // Create review in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create review
      const review = await tx.$queryRaw<Array<{
        id: string;
        product_id: string;
        user_id: string;
        rating: number;
        title: string | null;
        comment: string | null;
        status: string;
        verified_purchase: boolean;
        is_anonymous: boolean;
      }>>`
        INSERT INTO reviews (
          id, product_id, variant_id, user_id, rating, title, comment,
          status, verified_purchase, is_anonymous, created_at, updated_at
        )
        VALUES (
          gen_random_uuid(),
          ${body.productId}::uuid,
          ${body.variantId || null}::uuid,
          ${payload.userId}::uuid,
          ${body.rating},
          ${body.title || null},
          ${body.comment || null},
          'pending', -- Auto-moderation can change this
          ${body.verifiedPurchase || false},
          ${body.isAnonymous || false},
          NOW(),
          NOW()
        )
        RETURNING id, product_id, user_id, rating, title, comment, status, verified_purchase, is_anonymous
      `;

      const reviewData = review[0];
      if (!reviewData) {
        throw new Error('Failed to create review');
      }

      // Auto-moderation (simple heuristics)
      let moderationStatus = 'pending';
      const comment = body.comment?.toLowerCase() || '';
      const title = body.title?.toLowerCase() || '';

      // Check for spam keywords (simplified)
      const spamKeywords = ['spam', 'fake', 'scam'];
      const hasSpam = spamKeywords.some(keyword => 
        comment.includes(keyword) || title.includes(keyword)
      );

      // Check for minimum length
      const hasMinContent = (body.comment && body.comment.length >= 10) || 
                           (body.title && body.title.length >= 5);

      if (hasSpam) {
        moderationStatus = 'rejected';
      } else if (hasMinContent && body.rating >= 3) {
        // Auto-approve if has content and decent rating
        moderationStatus = 'approved';
      }

      // Update status if auto-moderation decided
      if (moderationStatus !== 'pending') {
        await tx.$executeRaw`
          UPDATE reviews
          SET status = ${moderationStatus},
              moderated_at = NOW()
          WHERE id = ${reviewData.id}::uuid
        `;
      }

      // Create review media
      if (body.media && body.media.length > 0) {
        for (const mediaItem of body.media) {
          await tx.$executeRaw`
            INSERT INTO review_media (
              id, review_id, s3_key, url, media_type, order_index, created_at
            )
            VALUES (
              gen_random_uuid(),
              ${reviewData.id}::uuid,
              ${mediaItem.s3_key},
              ${mediaItem.url || null},
              ${mediaItem.media_type},
              ${mediaItem.order_index || 0},
              NOW()
            )
          `;
        }
      }

      // Emit outbox event for review creation
      await tx.$executeRaw`
        SELECT emit_outbox_event(
          'review.created',
          'review',
          ${reviewData.id}::uuid,
          ${JSON.stringify({ productId: body.productId, rating: body.rating })}::jsonb,
          NULL
        )
      `;

      return {
        id: reviewData.id,
        product_id: reviewData.product_id,
        rating: reviewData.rating,
        title: reviewData.title,
        comment: reviewData.comment,
        status: moderationStatus,
        verified_purchase: reviewData.verified_purchase,
        is_anonymous: reviewData.is_anonymous
      };
    });

    return NextResponse.json({
      success: true,
      review: result
    }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/reviews:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/reviews
 * 
 * Get reviews for a product with pagination
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const productId = searchParams.get('productId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const status = searchParams.get('status') || 'approved'; // Only show approved by default

    if (!productId) {
      return NextResponse.json(
        { error: 'productId required' },
        { status: 400 }
      );
    }

    // Fetch reviews and total count using Prisma
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          productId,
          status,
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          verifiedPurchase: true,
          isAnonymous: true,
          createdAt: true,
          helpfulCount: true,
          user: {
          select: {
              id: true,
              name: true,
            },
          },
          media: {
            select: {
              id: true,
              s3Key: true,
              url: true,
              mediaType: true,
              orderIndex: true,
            },
            orderBy: { orderIndex: 'asc' },
          },
          _count: {
            select: {
              helpfulVotes: true,
            },
          },
        },
      }),
      prisma.review.count({
        where: {
          productId,
          status,
        },
      }),
    ]);

    const transformedReviews = reviews.map(review => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      verified_purchase: review.verifiedPurchase,
      is_anonymous: review.isAnonymous,
      user: review.isAnonymous
        ? null
        : {
            name: review.user?.name || 'Anonymous',
          },
      helpful_count: Number(
        review.helpfulCount ?? review._count.helpfulVotes ?? 0
      ),
      media: review.media.map(m => ({
        id: m.id,
        s3_key: m.s3Key,
        url: m.url,
        media_type: m.mediaType,
        order_index: m.orderIndex,
      })),
      created_at: review.createdAt.toISOString(),
    }));

    return NextResponse.json({
      reviews: transformedReviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error in GET /api/reviews:', error);
    console.error('Error details:', {
      message: error?.message,
      stack: error?.stack,
    });
    return NextResponse.json(
      { 
        error: error?.message || 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error?.stack : undefined
      },
      { status: 500 }
    );
  }
}

