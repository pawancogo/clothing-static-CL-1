// Resend Admin Invitation API
// POST /api/admin/invite/resend

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { ADMIN_ROLE_SLUGS, userHasAdminRole } from '@/lib/auth/roles';
import { createVerificationToken } from '@/lib/email/verification';
import { VerificationType } from '@prisma/client';
import { getAdminInvitationTemplate } from '@/lib/email/templates';
import { sendEmail } from '@/lib/email/smtp';

export const dynamic = 'force-dynamic';

const resendSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
});

export async function POST(request: NextRequest) {
  try {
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
    const { userId } = resendSchema.parse(body);

    const adminMembership = await prisma.organizationUser.findFirst({
      where: {
        userId,
        organization: { slug: 'platform' },
        role: {
          slug: { in: [...ADMIN_ROLE_SLUGS] },
        },
      },
      include: {
        user: true,
        role: true,
      },
    });

    if (!adminMembership) {
      return NextResponse.json(
        { error: 'Admin invitation not found' },
        { status: 404 }
      );
    }

    if (adminMembership.user.emailVerified) {
      return NextResponse.json(
        { error: 'User is already verified' },
        { status: 400 }
      );
    }

    await prisma.verificationToken.deleteMany({
      where: {
        userId,
        type: VerificationType.ADMIN_INVITATION,
      },
    });

    const { token: invitationToken } = await createVerificationToken(
      userId,
      VerificationType.ADMIN_INVITATION,
      168
    );

    const baseUrl =
      process.env.NEXTAUTH_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:4100';
    const invitationLink = `${baseUrl}/auth/accept-invitation?token=${invitationToken}&type=admin`;

    try {
      const template = getAdminInvitationTemplate({
        name: adminMembership.user.name || adminMembership.user.email,
        invitationLink,
        invitedBy: payload.name || payload.email,
      });

      await sendEmail({
        to: adminMembership.user.email,
        subject: 'Admin Invitation - Resent',
        html: template.html,
        text: template.text,
      });
    } catch (emailError) {
      console.error('Failed to send invitation email:', emailError);
      return NextResponse.json(
        { error: 'Failed to send invitation email' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Invitation resent successfully',
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Resend admin invitation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to resend invitation' },
      { status: 500 }
    );
  }
}





