/**
 * Admin API Routes for Individual Review Management
 * 
 * GET /api/admin/reviews/[id] - Get review details
 * PATCH /api/admin/reviews/[id] - Update review status (moderate)
 * DELETE /api/admin/reviews/[id] - Delete review
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest } from '@/lib/auth/jwt';
import { verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';

async function checkAdminAuth(request: NextRequest) {
  const token = getTokenFromRequest(request);
  if (!token) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), payload: null };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), payload: null };
  }

  const requesterIsAdmin =
    userHasAdminRole(payload.roles) || (await isAdmin(payload.userId));

  if (!requesterIsAdmin) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }), payload: null };
  }

  return { error: null, payload };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await checkAdminAuth(request);
    if (authCheck.error) return authCheck.error;

    const { id } = await params;

    // Fetch review with all related data
    const review = await prisma.$queryRaw<Array<{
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
      variant_sku: string | null;
      user_name: string | null;
      user_email: string | null;
    }>>`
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
        pv.sku as variant_sku,
        u.name as user_name,
        u.email as user_email
      FROM reviews r
      LEFT JOIN products p ON r.product_id = p.id
      LEFT JOIN product_variants pv ON r.variant_id = pv.id
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = ${id}::uuid
      LIMIT 1
    `;

    if (review.length === 0) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const reviewData = review[0];

    // Get review media
    const media = await prisma.$queryRaw<Array<{
      id: string;
      s3_key: string;
      url: string | null;
      media_type: string;
      order_index: number;
      created_at: Date;
    }>>`
      SELECT id, s3_key, url, media_type, order_index, created_at
      FROM review_media
      WHERE review_id = ${id}::uuid
      ORDER BY order_index
    `;

    // Get helpful votes
    const helpfulVotes = await prisma.$queryRaw<Array<{
      user_id: string;
      created_at: Date;
    }>>`
      SELECT user_id, created_at
      FROM review_helpful_votes
      WHERE review_id = ${id}::uuid
      ORDER BY created_at DESC
    `;

    // Get flags
    const flags = await prisma.$queryRaw<Array<{
      id: string;
      user_id: string;
      reason: string | null;
      created_at: Date;
    }>>`
      SELECT id, user_id, reason, created_at
      FROM review_flags
      WHERE review_id = ${id}::uuid
      ORDER BY created_at DESC
    `;

    return NextResponse.json({
      id: reviewData.id,
      product: {
        id: reviewData.product_id,
        name: reviewData.product_name,
        slug: reviewData.product_slug,
      },
      variant: reviewData.variant_id ? {
        id: reviewData.variant_id,
        sku: reviewData.variant_sku,
      } : null,
      user: reviewData.is_anonymous ? null : {
        id: reviewData.user_id,
        name: reviewData.user_name,
        email: reviewData.user_email,
      },
      rating: reviewData.rating,
      title: reviewData.title,
      comment: reviewData.comment,
      status: reviewData.status,
      moderationNotes: reviewData.moderation_notes,
      moderatedBy: reviewData.moderated_by,
      moderatedAt: reviewData.moderated_at?.toISOString() || null,
      helpfulCount: Number(reviewData.helpful_count || 0),
      helpfulVotes: helpfulVotes.map(v => ({
        userId: v.user_id,
        createdAt: v.created_at.toISOString(),
      })),
      flags: flags.map(f => ({
        id: f.id,
        userId: f.user_id,
        reason: f.reason,
        createdAt: f.created_at.toISOString(),
      })),
      verifiedPurchase: reviewData.verified_purchase,
      isAnonymous: reviewData.is_anonymous,
      media: media.map(m => ({
        id: m.id,
        s3_key: m.s3_key,
        url: m.url,
        media_type: m.media_type,
        order_index: m.order_index,
        created_at: m.created_at.toISOString(),
      })),
      createdAt: reviewData.created_at.toISOString(),
      updatedAt: reviewData.updated_at.toISOString(),
    });
  } catch (error: any) {
    console.error('Error in GET /api/admin/reviews/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await checkAdminAuth(request);
    if (authCheck.error) return authCheck.error;
    const { payload } = authCheck;

    const { id } = await params;
    const body = await request.json();

    const { status, moderationNotes } = body;

    // Validate status
    const validStatuses = ['pending', 'approved', 'rejected', 'flagged'];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    // Update review
    const result = await prisma.$transaction(async (tx) => {
      // Update review status
      const updateData: any = {};
      if (status) {
        updateData.status = status;
        updateData.moderated_by = payload.userId;
        updateData.moderated_at = new Date();
      }
      if (moderationNotes !== undefined) {
        updateData.moderation_notes = moderationNotes;
      }

      if (Object.keys(updateData).length === 0) {
        throw new Error('No fields to update');
      }

      await tx.$executeRaw`
        UPDATE reviews
        SET 
          status = ${updateData.status || null},
          moderation_notes = ${updateData.moderation_notes || null},
          moderated_by = ${updateData.moderated_by || null}::uuid,
          moderated_at = ${updateData.moderated_at || null},
          updated_at = NOW()
        WHERE id = ${id}::uuid
      `;

      // Emit outbox event for review status change
      await tx.$executeRaw`
        SELECT emit_outbox_event(
          'review.status_changed',
          'review',
          ${id}::uuid,
          ${JSON.stringify({ status, moderatedBy: payload.userId })}::jsonb,
          NULL
        )
      `;

      // If approved, update product stats
      if (status === 'approved') {
        // Trigger product stats recalculation (async)
        await tx.$executeRaw`
          SELECT emit_outbox_event(
            'product.stats_recalculate',
            'product',
            (SELECT product_id FROM reviews WHERE id = ${id}::uuid),
            '{}'::jsonb,
            NULL
          )
        `;
      }

      return { success: true };
    });

    return NextResponse.json({
      success: true,
      message: 'Review updated successfully',
    });
  } catch (error: any) {
    console.error('Error in PATCH /api/admin/reviews/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await checkAdminAuth(request);
    if (authCheck.error) return authCheck.error;
    const { payload } = authCheck;

    const { id } = await params;

    // Get product ID before deletion for stats update
    const review = await prisma.$queryRaw<Array<{ product_id: string }>>`
      SELECT product_id FROM reviews WHERE id = ${id}::uuid LIMIT 1
    `;

    if (review.length === 0) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const productId = review[0].product_id;

    // Delete review (cascade will handle media, votes, flags)
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        DELETE FROM reviews WHERE id = ${id}::uuid
      `;

      // Emit outbox event
      await tx.$executeRaw`
        SELECT emit_outbox_event(
          'review.deleted',
          'review',
          ${id}::uuid,
          ${JSON.stringify({ deletedBy: payload.userId })}::jsonb,
          NULL
        )
      `;

      // Trigger product stats recalculation
      await tx.$executeRaw`
        SELECT emit_outbox_event(
          'product.stats_recalculate',
          'product',
          ${productId}::uuid,
          '{}'::jsonb,
          NULL
        )
      `;
    });

    return NextResponse.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error: any) {
    console.error('Error in DELETE /api/admin/reviews/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

