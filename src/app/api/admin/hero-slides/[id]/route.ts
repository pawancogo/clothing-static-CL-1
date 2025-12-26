import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { isAdmin } from '@/lib/auth/permissions';
import { heroSlideUpdateSchema } from '@/lib/validators/hero-slide';
import { z } from 'zod';

async function authorizeAdmin(request: NextRequest) {
  const token = getTokenFromRequest(request);
  if (!token) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const requesterIsAdmin =
    userHasAdminRole(payload.roles) || (await isAdmin(payload.userId));

  if (!requesterIsAdmin) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { payload };
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authorizeAdmin(request);
  if ('error' in auth) {
    return auth.error;
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const validated = heroSlideUpdateSchema.parse(body);

    const slide = await prisma.heroSlide.update({
      where: { id },
      data: {
        ...(validated.title !== undefined && { title: validated.title }),
        ...(validated.subtitle !== undefined && { subtitle: validated.subtitle }),
        ...(validated.description !== undefined && { description: validated.description }),
        ...(validated.imageUrl !== undefined && { imageUrl: validated.imageUrl }),
        ...(validated.linkUrl !== undefined && { linkUrl: validated.linkUrl }),
        ...(validated.buttonText !== undefined && { buttonText: validated.buttonText }),
        ...(validated.order !== undefined && { order: validated.order }),
        ...(validated.overlay !== undefined && { overlay: validated.overlay }),
        ...(validated.isActive !== undefined && { isActive: validated.isActive }),
        updatedById: auth.payload.userId,
      },
    });

    return NextResponse.json({
      ...slide,
      createdAt: slide.createdAt.toISOString(),
      updatedAt: slide.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.flatten() },
        { status: 400 }
      );
    }

    console.error('Error updating hero slide:', error);
    return NextResponse.json(
      { error: 'Failed to update hero slide' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authorizeAdmin(request);
  if ('error' in auth) {
    return auth.error;
  }

  try {
    const { id } = await params;
    await prisma.heroSlide.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting hero slide:', error);
    return NextResponse.json(
      { error: 'Failed to delete hero slide' },
      { status: 500 }
    );
  }
}

