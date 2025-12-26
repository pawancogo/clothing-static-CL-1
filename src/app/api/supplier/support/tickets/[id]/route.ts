import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { TicketStatus, TicketPriority } from '@prisma/client';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
});

export async function PATCH(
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
    const validated = updateSchema.parse(body);

    if (!validated.status && !validated.priority) {
      return NextResponse.json(
        { error: 'Nothing to update' },
        { status: 400 }
      );
    }

    const updatedTicket = await prisma.supportTicket.update({
      where: { id },
      data: {
        status: validated.status ?? ticket.status,
        priority: validated.priority ?? ticket.priority,
        updatedAt: new Date(),
        resolvedAt:
          validated.status && ['RESOLVED', 'CLOSED'].includes(validated.status)
            ? new Date()
            : ticket.resolvedAt,
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedTicket,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update support ticket error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update ticket' },
      { status: 500 }
    );
  }
}

