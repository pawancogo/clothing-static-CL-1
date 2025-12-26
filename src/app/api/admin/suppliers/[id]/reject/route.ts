// Reject Supplier Onboarding
// POST /api/admin/suppliers/[id]/reject

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { sendEmail } from '@/lib/email/smtp';
import { getSupplierRejectionTemplate } from '@/lib/email/templates';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const rejectSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is required'),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify admin authentication
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requesterIsAdmin =
      userHasAdminRole(payload.roles) || (await isAdmin(payload.userId));

    if (!requesterIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Await params (Next.js 15+ requirement)
    const { id: organizationId } = await params;
    const body = await request.json();
    const { reason } = rejectSchema.parse(body);

    // Find organization
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        users: {
          include: {
            user: true,
            role: true,
          },
        },
      },
    });

    if (!organization) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      );
    }

    if (organization.onboardingStatus === 'REJECTED') {
      return NextResponse.json(
        { error: 'Organization is already rejected' },
        { status: 400 }
      );
    }

    // Update organization status
    await prisma.$transaction([
      prisma.organization.update({
        where: { id: organizationId },
        data: {
          status: 'REJECTED',
          onboardingStatus: 'REJECTED',
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: payload.userId,
          action: 'organization.rejected',
          resource: 'organization',
          resourceId: organizationId,
          changes: {
            status: 'REJECTED',
            onboardingStatus: 'REJECTED',
            reason,
          },
        },
      }),
    ]);

    // Send rejection email to organization owner
    const owner = organization.users.find(
      (ou) => ou.role.slug === 'supplier-owner'
    );

    if (owner?.user.email) {
      try {
        const template = getSupplierRejectionTemplate({
          organizationName: organization.name,
          reason,
        });

        await sendEmail({
          to: owner.user.email,
          subject: 'Supplier Account Application Status',
          html: template.html,
          text: template.text,
        });
      } catch (emailError) {
        console.error('Failed to send rejection email:', emailError);
        // Continue even if email fails
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Supplier rejected successfully',
      data: {
        organizationId: organization.id,
        status: 'REJECTED',
      },
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Reject supplier error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to reject supplier' },
      { status: 500 }
    );
  }
}

