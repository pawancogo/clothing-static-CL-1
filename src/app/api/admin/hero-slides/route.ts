import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { isAdmin } from '@/lib/auth/permissions';
import { heroSlideSchema } from '@/lib/validators/hero-slide';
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

export async function GET(request: NextRequest) {
  const auth = await authorizeAdmin(request);
  if ('error' in auth) {
    return auth.error;
  }

  try {
    const slides = await prisma.heroSlide.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });

    return NextResponse.json(
      slides.map((slide) => ({
        ...slide,
        createdAt: slide.createdAt.toISOString(),
        updatedAt: slide.updatedAt.toISOString(),
      }))
    );
  } catch (error) {
    console.error('Error fetching hero slides:', error);
    return NextResponse.json(
      { error: 'Failed to fetch hero slides' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await authorizeAdmin(request);
  if ('error' in auth) {
    return auth.error;
  }

  try {
    const body = await request.json();
    const validated = heroSlideSchema.parse(body);

    const slide = await prisma.heroSlide.create({
      data: {
        title: validated.title,
        subtitle: validated.subtitle || null,
        description: validated.description || null,
        imageUrl: validated.imageUrl,
        linkUrl: validated.linkUrl || null,
        buttonText: validated.buttonText || null,
        order: validated.order ?? 0,
        overlay: validated.overlay ?? true,
        isActive: validated.isActive ?? true,
        createdById: auth.payload.userId,
        updatedById: auth.payload.userId,
      },
    });

    return NextResponse.json(
      {
        ...slide,
        createdAt: slide.createdAt.toISOString(),
        updatedAt: slide.updatedAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.flatten() },
        { status: 400 }
      );
    }

    console.error('Error creating hero slide:', error);
    return NextResponse.json(
      { error: 'Failed to create hero slide' },
      { status: 500 }
    );
  }
}

