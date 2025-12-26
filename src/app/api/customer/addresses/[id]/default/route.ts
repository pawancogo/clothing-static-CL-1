import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Verify ownership
    const existing = await prisma.shippingAddress.findFirst({
      where: { id, userId: payload.userId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    }

    // Unset all other defaults
    await prisma.shippingAddress.updateMany({
      where: { userId: payload.userId, isDefault: true },
      data: { isDefault: false },
    });

    // Set this as default
    const address = await prisma.shippingAddress.update({
      where: { id },
      data: { isDefault: true },
    });

    return NextResponse.json(address);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update default address' },
      { status: 500 }
    );
  }
}

