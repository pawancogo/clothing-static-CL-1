import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const messageSchema = z.object({
  body: z.string().min(1, 'Message cannot be empty'),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/support');
    const { id } = await params;

    const ticket = await prisma.supportTicket.findFirst({
      where: {
        id,
      organizationId: payload.organizationId!,
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const body = await request.json();
    const validated = messageSchema.parse(body);

    const message = await prisma.ticketMessage.create({
      data: {
        ticketId: id,
        message: validated.body,
        userId: payload.userId,
        isInternal: false,
      },
    });

    await prisma.supportTicket.update({
      where: { id },
      data: {
        status: ticket.status === 'WAITING_CUSTOMER' ? 'IN_PROGRESS' : ticket.status,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: message,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create ticket message error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send message' },
      { status: 500 }
    );
  }
}

