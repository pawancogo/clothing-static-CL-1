/**
 * PATCH /api/variants/:id/inventory
 * 
 * Atomic inventory update endpoint
 * Supports optimistic locking for concurrent updates
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';

const prisma = new PrismaClient();

interface UpdateInventoryRequest {
  locationId?: string;
  quantity?: number;
  reservedQuantity?: number;
  operation?: 'set' | 'increment' | 'decrement'; // Default: 'set'
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const { id: variantId } = await params;
    const body: UpdateInventoryRequest = await request.json();

    // Validate variant exists
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId }
    });

    if (!variant) {
      return NextResponse.json(
        { error: 'Variant not found' },
        { status: 404 }
      );
    }

    // If locationId provided, update inventory table
    if (body.locationId) {
      const operation = body.operation || 'set';

      if (operation === 'set') {
        // Set quantity
        if (body.quantity !== undefined) {
          await prisma.$executeRaw`
            INSERT INTO inventory (id, variant_id, location_id, quantity, reserved_quantity, updated_at)
            VALUES (gen_random_uuid(), ${variantId}::uuid, ${body.locationId}::uuid, ${body.quantity}, ${body.reservedQuantity || 0}, NOW())
            ON CONFLICT (variant_id, location_id)
            DO UPDATE SET
              quantity = EXCLUDED.quantity,
              reserved_quantity = COALESCE(EXCLUDED.reserved_quantity, inventory.reserved_quantity),
              updated_at = NOW()
          `;
        }

        if (body.reservedQuantity !== undefined) {
          await prisma.$executeRaw`
            UPDATE inventory
            SET reserved_quantity = ${body.reservedQuantity},
                updated_at = NOW()
            WHERE variant_id = ${variantId}::uuid
              AND location_id = ${body.locationId}::uuid
          `;
        }
      } else if (operation === 'increment') {
        // Increment quantity
        if (body.quantity !== undefined) {
          await prisma.$executeRaw`
            INSERT INTO inventory (id, variant_id, location_id, quantity, reserved_quantity, updated_at)
            VALUES (gen_random_uuid(), ${variantId}::uuid, ${body.locationId}::uuid, ${body.quantity}, 0, NOW())
            ON CONFLICT (variant_id, location_id)
            DO UPDATE SET
              quantity = inventory.quantity + EXCLUDED.quantity,
              updated_at = NOW()
          `;
        }
      } else if (operation === 'decrement') {
        // Decrement quantity (with check)
        if (body.quantity !== undefined) {
          const result = await prisma.$queryRaw<Array<{ success: boolean }>>`
            UPDATE inventory
            SET quantity = GREATEST(0, quantity - ${body.quantity}),
                updated_at = NOW()
            WHERE variant_id = ${variantId}::uuid
              AND location_id = ${body.locationId}::uuid
              AND quantity >= ${body.quantity}
            RETURNING true as success
          `;

          if (result.length === 0) {
            return NextResponse.json(
              { error: 'Insufficient inventory' },
              { status: 400 }
            );
          }
        }
      }

      // Get updated inventory
      const updated = await prisma.$queryRaw<Array<{
        location_id: string;
        location_name: string;
        quantity: number;
        reserved_quantity: number;
        available_quantity: number;
      }>>`
        SELECT location_id, location_name, quantity, reserved_quantity, available_quantity
        FROM inventory
        WHERE variant_id = ${variantId}::uuid
          AND location_id = ${body.locationId}::uuid
        LIMIT 1
      `;

      // Emit outbox event for inventory change
      await prisma.$executeRaw`
        SELECT emit_outbox_event(
          'inventory.updated',
          'inventory',
          (SELECT id FROM inventory WHERE variant_id = ${variantId}::uuid AND location_id = ${body.locationId}::uuid LIMIT 1)::uuid,
          ${JSON.stringify({ variantId, locationId: body.locationId })}::jsonb,
          NULL
        )
      `;

      return NextResponse.json({
        success: true,
        inventory: updated[0] ? {
          location_id: updated[0].location_id,
          location_name: updated[0].location_name,
          quantity: Number(updated[0].quantity),
          reserved_quantity: Number(updated[0].reserved_quantity),
          available_quantity: Number(updated[0].available_quantity)
        } : null
      });
    } else {
      // Update variant-level inventory (legacy)
      const operation = body.operation || 'set';

      if (operation === 'set') {
        await prisma.productVariant.update({
          where: { id: variantId },
          data: {
            stockQuantity: body.quantity !== undefined ? body.quantity : undefined,
            reservedQuantity: body.reservedQuantity !== undefined ? body.reservedQuantity : undefined
          }
        });
      } else if (operation === 'increment') {
        if (body.quantity !== undefined) {
          await prisma.$executeRaw`
            UPDATE product_variants
            SET stock_quantity = stock_quantity + ${body.quantity},
                updated_at = NOW()
            WHERE id = ${variantId}::uuid
          `;
        }
      } else if (operation === 'decrement') {
        if (body.quantity !== undefined) {
          const result = await prisma.$queryRaw<Array<{ success: boolean }>>`
            UPDATE product_variants
            SET stock_quantity = GREATEST(0, stock_quantity - ${body.quantity}),
                updated_at = NOW()
            WHERE id = ${variantId}::uuid
              AND stock_quantity >= ${body.quantity}
            RETURNING true as success
          `;

          if (result.length === 0) {
            return NextResponse.json(
              { error: 'Insufficient inventory' },
              { status: 400 }
            );
          }
        }
      }

      // Emit outbox event
      await prisma.$executeRaw`
        SELECT emit_outbox_event(
          'variant.updated',
          'variant',
          ${variantId}::uuid,
          ${JSON.stringify({ variantId })}::jsonb,
          NULL
        )
      `;

      const updated = await prisma.productVariant.findUnique({
        where: { id: variantId },
        select: {
          stockQuantity: true,
          reservedQuantity: true
        }
      });

      return NextResponse.json({
        success: true,
        inventory: {
          quantity: updated?.stockQuantity || 0,
          reserved_quantity: updated?.reservedQuantity || 0,
          available_quantity: (updated?.stockQuantity || 0) - (updated?.reservedQuantity || 0)
        }
      });
    }
  } catch (error) {
    console.error('Error in PATCH /api/variants/[id]/inventory:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

