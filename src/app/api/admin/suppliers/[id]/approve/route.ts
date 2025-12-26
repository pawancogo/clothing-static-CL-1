// Approve Supplier Onboarding
// POST /api/admin/suppliers/[id]/approve

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { sendEmail } from '@/lib/email/smtp';
import { getSupplierApprovalTemplate } from '@/lib/email/templates';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const approveSchema = z.object({
  reason: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await params (Next.js 15+ requirement)
    const { id: organizationId } = await params;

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
    const body = await request.json();
    const { reason } = approveSchema.parse(body);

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

    if (organization.onboardingStatus === 'APPROVED') {
      return NextResponse.json(
        { error: 'Organization is already approved' },
        { status: 400 }
      );
    }

    // Ensure actor exists before logging (may be service tokens)
    const actor = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, name: true },
    });

    // Update organization status with verification tracking
    await prisma.$transaction([
      prisma.organization.update({
        where: { id: organizationId },
        data: {
          status: 'ACTIVE',
          onboardingStatus: 'APPROVED',
          verifiedBy: payload.userId, // Track who verified
          verifiedAt: new Date(), // Track when verified
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: actor ? payload.userId : null,
          action: 'organization.approved',
          resource: 'organization',
          resourceId: organizationId,
          changes: {
            status: 'ACTIVE',
            onboardingStatus: 'APPROVED',
            verifiedBy: payload.userId,
            verifiedAt: new Date().toISOString(),
            reason: reason || undefined,
            actorFallback:
              actor?.id
                ? undefined
                : {
                    userId: payload.userId,
                  },
          },
        },
      }),
    ]);

    // Send approval email to organization owner
    const owner = organization.users.find(
      (ou) => ou.role.slug === 'supplier-owner'
    );

    if (owner?.user.email) {
      try {
        const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
        const loginLink = `${baseUrl}/supplier/login`;

        const template = getSupplierApprovalTemplate({
          organizationName: organization.name,
          loginLink,
        });

        await sendEmail({
          to: owner.user.email,
          subject: 'Your Supplier Account Has Been Approved',
          html: template.html,
          text: template.text,
        });
      } catch (emailError) {
        console.error('Failed to send approval email:', emailError);
        // Continue even if email fails
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Supplier approved successfully',
      data: {
        organizationId: organization.id,
        status: 'ACTIVE',
        verifiedBy: payload.userId,
        verifiedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Approve supplier error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to approve supplier' },
      { status: 500 }
    );
  }
}

