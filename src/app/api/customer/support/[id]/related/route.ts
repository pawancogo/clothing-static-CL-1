import { NextRequest, NextResponse } from 'next/server';
import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireCustomerSession();
    const { id: ticketId } = await params;
    const limit = parseInt(request.nextUrl.searchParams.get('limit') || '4');

    // Get the current ticket to find related ones
    const currentTicket = await prisma.supportTicket.findFirst({
      where: { id: ticketId, userId: payload.userId },
      select: {
        category: true,
        priority: true,
        status: true,
      },
    });

    if (!currentTicket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Find related tickets based on category, priority, or status
    const whereConditions: any[] = [];

    // Same category
    if (currentTicket.category) {
      whereConditions.push({ category: currentTicket.category });
    }

    // Same priority
    whereConditions.push({ priority: currentTicket.priority });

    // Find related tickets (excluding current ticket)
    const relatedTickets = await prisma.supportTicket.findMany({
      where: {
        id: { not: ticketId },
        userId: payload.userId,
        OR: whereConditions.length > 0 ? whereConditions : undefined,
      },
      select: {
        id: true,
        ticketNumber: true,
        subject: true,
        category: true,
        priority: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [
        { updatedAt: 'desc' },
        { createdAt: 'desc' },
      ],
      take: limit,
    });

    return NextResponse.json({
      tickets: relatedTickets,
    });
  } catch (error: any) {
    console.error('Error fetching related tickets:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch related tickets' },
      { status: 500 }
    );
  }
}

