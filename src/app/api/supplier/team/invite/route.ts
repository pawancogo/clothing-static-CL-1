import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const inviteSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  roleId: z.string().uuid(),
});

const SUPPLIER_ROLE_SLUGS = [
  'supplier-owner',
  'catalog-manager',
  'order-manager',
  'support-manager',
  'finance-manager',
];

export async function POST(request: NextRequest) {
  try {
    const payload = await requireSupplierSession('/supplier/team');
    const body = await request.json();
    const validated = inviteSchema.parse(body);

    const role = await prisma.role.findUnique({
      where: { id: validated.roleId },
    });

    if (!role || !SUPPLIER_ROLE_SLUGS.includes(role.slug)) {
      return NextResponse.json(
        { error: 'Invalid role selected' },
        { status: 400 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { email: validated.email },
    });

    if (!user) {
      const bcrypt = await import('bcryptjs');
      const temporaryPassword = crypto.randomBytes(12).toString('base64');
      const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

      user = await prisma.user.create({
        data: {
          email: validated.email,
          name: validated.name || null,
          passwordHash: hashedPassword,
        },
      });
    }

    const existingMembership = await prisma.organizationUser.findFirst({
      where: {
        userId: user.id,
      organizationId: payload.organizationId!,
      },
    });

    if (existingMembership) {
      return NextResponse.json(
        { error: 'User is already part of this organization' },
        { status: 400 }
      );
    }

    await prisma.organizationUser.create({
      data: {
      organizationId: payload.organizationId!,
        userId: user.id,
        roleId: validated.roleId,
        invitedBy: payload.userId,
        status: 'ACTIVE',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Team member invited successfully',
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Team invite error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to invite team member' },
      { status: 500 }
    );
  }
}

