import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { subject, category, priority, orderId, message } = body;

    if (!subject || !message) {
      return NextResponse.json(
        { error: 'Subject and message are required' },
        { status: 400 }
      );
    }

    if (orderId) {
      const order = await prisma.order.findFirst({
        where: { id: orderId, userId: payload.userId },
        select: { id: true },
      });
      if (!order) {
        return NextResponse.json(
          { error: 'Invalid order selected' },
          { status: 400 }
        );
      }
    }

    const ticketNumber = `SUP-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId: payload.userId,
        orderId: orderId || null,
        subject,
        category,
        priority,
        status: 'OPEN',
        messages: {
          create: {
            userId: payload.userId,
            message: message,
            isInternal: false,
          },
        },
      },
    });

    return NextResponse.json(ticket, { status: 201 });
  } catch (error: any) {
    console.error('Support ticket error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create ticket' },
      { status: 500 }
    );
  }
}

