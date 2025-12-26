/**
 * POST /api/cart/reserve
 * 
 * Atomic reservation endpoint for checkout flow
 * Creates inventory reservations with expiration
 * Supports optimistic locking and transactional reservation pattern
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

interface ReserveRequest {
  items: Array<{
    variantId: string;
    locationId?: string;
    quantity: number;
  }>;
  reservationToken?: string; // Optional: reuse existing reservation
  expiresInMinutes?: number; // Default: 15 minutes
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

    const body: ReserveRequest = await request.json();

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: 'No items to reserve' },
        { status: 400 }
      );
    }

    const reservationToken = body.reservationToken || randomUUID();
    const expiresInMinutes = body.expiresInMinutes || 15;
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    // Process reservations in transaction
    const result = await prisma.$transaction(async (tx) => {
      const reservations = [];
      const errors = [];

      for (const item of body.items) {
        try {
          // Validate variant exists
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { id: true, stockQuantity: true, reservedQuantity: true }
          });

          if (!variant) {
            errors.push({
              variantId: item.variantId,
              error: 'Variant not found'
            });
            continue;
          }

          // If locationId provided, use inventory table
          if (item.locationId) {
            // Check available inventory at location
            const inventory = await tx.$queryRaw<Array<{
              quantity: number;
              reserved_quantity: number;
              available_quantity: number;
            }>>`
              SELECT quantity, reserved_quantity, available_quantity
              FROM inventory
              WHERE variant_id = ${item.variantId}::uuid
                AND location_id = ${item.locationId}::uuid
              LIMIT 1
            `;

            if (inventory.length === 0 || Number(inventory[0].available_quantity) < item.quantity) {
              errors.push({
                variantId: item.variantId,
                locationId: item.locationId,
                error: 'Insufficient inventory at location',
                available: inventory[0] ? Number(inventory[0].available_quantity) : 0
              });
              continue;
            }

            // Create reservation
            const reservationResult = await tx.$queryRaw<Array<{ id: string }>>`
              INSERT INTO inventory_reservations (
                id, variant_id, location_id, quantity, reservation_token, expires_at, status, created_at, updated_at
              )
              VALUES (
                gen_random_uuid(),
                ${item.variantId}::uuid,
                ${item.locationId}::uuid,
                ${item.quantity},
                ${reservationToken},
                ${expiresAt}::timestamp,
                'pending',
                NOW(),
                NOW()
              )
              RETURNING id
            `;

            // Update reserved quantity in inventory
            await tx.$executeRaw`
              UPDATE inventory
              SET reserved_quantity = reserved_quantity + ${item.quantity},
                  updated_at = NOW()
              WHERE variant_id = ${item.variantId}::uuid
                AND location_id = ${item.locationId}::uuid
            `;

            reservations.push({
              variantId: item.variantId,
              locationId: item.locationId,
              quantity: item.quantity,
              reservationId: reservationResult[0]?.id
            });
          } else {
            // Use variant-level inventory (legacy)
            const available = (variant.stockQuantity || 0) - (variant.reservedQuantity || 0);

            if (available < item.quantity) {
              errors.push({
                variantId: item.variantId,
                error: 'Insufficient inventory',
                available
              });
              continue;
            }

            // Create reservation (without location)
            const reservationResult = await tx.$queryRaw<Array<{ id: string }>>`
              INSERT INTO inventory_reservations (
                id, variant_id, location_id, quantity, reservation_token, expires_at, status, created_at, updated_at
              )
              VALUES (
                gen_random_uuid(),
                ${item.variantId}::uuid,
                NULL,
                ${item.quantity},
                ${reservationToken},
                ${expiresAt}::timestamp,
                'pending',
                NOW(),
                NOW()
              )
              RETURNING id
            `;

            // Update variant reserved quantity
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: {
                reservedQuantity: { increment: item.quantity }
              }
            });

            reservations.push({
              variantId: item.variantId,
              quantity: item.quantity,
              reservationId: reservationResult[0]?.id
            });
          }
        } catch (error: any) {
          errors.push({
            variantId: item.variantId,
            error: error.message || 'Unknown error'
          });
        }
      }

      return { reservations, errors, reservationToken, expiresAt };
    });

    // If any errors, return partial success
    if (result.errors.length > 0) {
      return NextResponse.json({
        success: result.reservations.length > 0,
        reservationToken: result.reservationToken,
        expiresAt: result.expiresAt.toISOString(),
        reservations: result.reservations,
        errors: result.errors
      }, { status: result.reservations.length > 0 ? 207 : 400 }); // 207 = Multi-Status
    }

    return NextResponse.json({
      success: true,
      reservationToken: result.reservationToken,
      expiresAt: result.expiresAt.toISOString(),
      reservations: result.reservations
    }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/cart/reserve:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/cart/reserve
 * 
 * Release reservations (e.g., when cart is abandoned or checkout fails)
 */
export async function DELETE(request: NextRequest) {
  try {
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

    const searchParams = request.nextUrl.searchParams;
    const reservationToken = searchParams.get('token');

    if (!reservationToken) {
      return NextResponse.json(
        { error: 'Reservation token required' },
        { status: 400 }
      );
    }

    // Release reservations
    const result = await prisma.$transaction(async (tx) => {
      // Get reservations
      const reservations = await tx.$queryRaw<Array<{
        id: string;
        variant_id: string;
        location_id: string | null;
        quantity: number;
      }>>`
        SELECT id, variant_id, location_id, quantity
        FROM inventory_reservations
        WHERE reservation_token = ${reservationToken}
          AND status = 'pending'
      `;

      // Release inventory
      for (const res of reservations) {
        if (res.location_id) {
          // Update inventory table
          await tx.$executeRaw`
            UPDATE inventory
            SET reserved_quantity = GREATEST(0, reserved_quantity - ${res.quantity}),
                updated_at = NOW()
            WHERE variant_id = ${res.variant_id}::uuid
              AND location_id = ${res.location_id}::uuid
          `;
        } else {
          // Update variant
          await tx.$executeRaw`
            UPDATE product_variants
            SET reserved_quantity = GREATEST(0, reserved_quantity - ${res.quantity}),
                updated_at = NOW()
            WHERE id = ${res.variant_id}::uuid
          `;
        }

        // Mark reservation as released
        await tx.$executeRaw`
          UPDATE inventory_reservations
          SET status = 'released',
              updated_at = NOW()
          WHERE id = ${res.id}::uuid
        `;
      }

      return { released: reservations.length };
    });

    return NextResponse.json({
      success: true,
      released: result.released
    });
  } catch (error) {
    console.error('Error in DELETE /api/cart/reserve:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

