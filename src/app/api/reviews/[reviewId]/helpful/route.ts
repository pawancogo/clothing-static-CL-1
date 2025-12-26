/**
 * POST /api/reviews/[reviewId]/helpful
 * 
 * Vote on a review as helpful or not helpful
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';

const prisma = new PrismaClient();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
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

    const { reviewId } = await params;
    const body = await request.json();
    const isHelpful = body.isHelpful !== false; // Default to true if not specified

    // Verify review exists
    const review = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM reviews
      WHERE id = ${reviewId}::uuid
      LIMIT 1
    `;

    if (review.length === 0) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Check if user already voted
    const existingVote = await prisma.$queryRaw<Array<{ id: string; is_helpful: boolean }>>`
      SELECT id, is_helpful
      FROM review_helpful_votes
      WHERE review_id = ${reviewId}::uuid
        AND user_id = ${payload.userId}::uuid
      LIMIT 1
    `;

    let helpfulCount: number;

    if (existingVote.length > 0) {
      // Update existing vote
      if (existingVote[0].is_helpful === isHelpful) {
        // Same vote, remove it (toggle off)
        await prisma.$executeRaw`
          DELETE FROM review_helpful_votes
          WHERE review_id = ${reviewId}::uuid
            AND user_id = ${payload.userId}::uuid
        `;
        
        // Recalculate helpful count
        const countResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
          SELECT COUNT(*) as count
          FROM review_helpful_votes
          WHERE review_id = ${reviewId}::uuid
            AND is_helpful = true
        `;
        helpfulCount = Number(countResult[0].count || 0);

        // Update review helpful_count
        await prisma.$executeRaw`
          UPDATE reviews
          SET helpful_count = ${helpfulCount}
          WHERE id = ${reviewId}::uuid
        `;
      } else {
        // Different vote, update it
        await prisma.$executeRaw`
          UPDATE review_helpful_votes
          SET is_helpful = ${isHelpful}
          WHERE review_id = ${reviewId}::uuid
            AND user_id = ${payload.userId}::uuid
        `;
        
        // Recalculate helpful count
        const countResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
          SELECT COUNT(*) as count
          FROM review_helpful_votes
          WHERE review_id = ${reviewId}::uuid
            AND is_helpful = true
        `;
        helpfulCount = Number(countResult[0].count || 0);

        // Update review helpful_count
        await prisma.$executeRaw`
          UPDATE reviews
          SET helpful_count = ${helpfulCount}
          WHERE id = ${reviewId}::uuid
        `;
      }
    } else {
      // Create new vote
      await prisma.$executeRaw`
        INSERT INTO review_helpful_votes (id, review_id, user_id, is_helpful, created_at)
        VALUES (
          gen_random_uuid(),
          ${reviewId}::uuid,
          ${payload.userId}::uuid,
          ${isHelpful},
          NOW()
        )
      `;
      
      // Recalculate helpful count
      const countResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*) as count
        FROM review_helpful_votes
        WHERE review_id = ${reviewId}::uuid
          AND is_helpful = true
      `;
      helpfulCount = Number(countResult[0].count || 0);

      // Update review helpful_count
      await prisma.$executeRaw`
        UPDATE reviews
        SET helpful_count = ${helpfulCount}
        WHERE id = ${reviewId}::uuid
      `;
    }

    return NextResponse.json({
      success: true,
      helpfulCount,
      hasVoted: existingVote.length === 0 || existingVote[0].is_helpful !== isHelpful,
      isHelpful
    });
  } catch (error) {
    console.error('Error in POST /api/reviews/[reviewId]/helpful:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/reviews/[reviewId]/helpful
 * 
 * Check if current user has voted on this review
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    // Check authentication
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json({
        hasVoted: false,
        isHelpful: null
      });
    }
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({
        hasVoted: false,
        isHelpful: null
      });
    }

    const { reviewId } = await params;

    const vote = await prisma.$queryRaw<Array<{ is_helpful: boolean }>>`
      SELECT is_helpful
      FROM review_helpful_votes
      WHERE review_id = ${reviewId}::uuid
        AND user_id = ${payload.userId}::uuid
      LIMIT 1
    `;

    if (vote.length === 0) {
      return NextResponse.json({
        hasVoted: false,
        isHelpful: null
      });
    }

    return NextResponse.json({
      hasVoted: true,
      isHelpful: vote[0].is_helpful
    });
  } catch (error) {
    console.error('Error in GET /api/reviews/[reviewId]/helpful:', error);
    return NextResponse.json({
      hasVoted: false,
      isHelpful: null
    });
  }
}

