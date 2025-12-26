import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  roleId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
});

const SUPPLIER_ROLE_SLUGS = [
  'supplier-owner',
  'catalog-manager',
  'order-manager',
  'support-manager',
  'finance-manager',
];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/team');
    const { id } = await params;

    const membership = await prisma.organizationUser.findFirst({
      where: {
        id,
      organizationId: payload.organizationId!,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 });
    }

    const body = await request.json();
    const validated = updateSchema.parse(body);

    if (!validated.roleId && !validated.status) {
      return NextResponse.json(
        { error: 'Nothing to update' },
        { status: 400 }
      );
    }

    if (validated.roleId) {
      const role = await prisma.role.findUnique({
        where: { id: validated.roleId },
      });
      if (!role || !SUPPLIER_ROLE_SLUGS.includes(role.slug)) {
        return NextResponse.json(
          { error: 'Invalid role selected' },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.organizationUser.update({
      where: { id },
      data: {
        roleId: validated.roleId ?? membership.roleId,
        status: validated.status ?? membership.status,
      },
      include: {
        role: true,
        user: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update team member error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update team member' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/team');
    const { id } = await params;

    const membership = await prisma.organizationUser.findFirst({
      where: {
        id,
        organizationId: payload.organizationId,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 });
    }

    await prisma.organizationUser.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: 'Team member removed',
    });
  } catch (error: any) {
    console.error('Remove team member error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to remove team member' },
      { status: 500 }
    );
  }
}

