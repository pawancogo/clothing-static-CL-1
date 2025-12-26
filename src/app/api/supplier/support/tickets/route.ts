import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

const createTicketSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  category: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  orderId: z.string().uuid().optional(),
  body: z.string().min(1, 'Message is required'),
});

export async function POST(request: NextRequest) {
  try {
    const payload = await requireSupplierSession('/supplier/support');
    const body = await request.json();
    const validated = createTicketSchema.parse(body);

    // Verify order belongs to supplier if provided
    if (validated.orderId) {
      const order = await prisma.order.findFirst({
        where: {
          id: validated.orderId,
          organizationId: payload.organizationId!,
        },
        select: { id: true },
      });

      if (!order) {
        return NextResponse.json(
          { error: 'Order not found or does not belong to your organization' },
          { status: 400 }
        );
      }
    }

    // Generate ticket number
    const ticketNumber = `SUP-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    // Create ticket with initial message
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId: payload.userId,
        organizationId: payload.organizationId!,
        orderId: validated.orderId || null,
        subject: validated.subject,
        category: validated.category || 'GENERAL',
        priority: validated.priority,
        status: 'OPEN',
        messages: {
          create: {
            message: validated.body,
            userId: payload.userId,
            isInternal: false,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: ticket,
    }, { status: 201 });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create support ticket error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create support ticket' },
      { status: 500 }
    );
  }
}

