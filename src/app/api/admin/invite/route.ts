// Admin Invitation API
// POST /api/admin/invite
// Invite a new admin user (requires existing admin to send invitation)

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { adminInvitationSchema } from '@/lib/validations/auth';
import { createVerificationToken } from '@/lib/email/verification';
import { sendEmail } from '@/lib/email/smtp';
import { getAdminInvitationTemplate } from '@/lib/email/templates';
import { VerificationType } from '@prisma/client';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';

export const dynamic = 'force-dynamic';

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
    const validatedData = adminInvitationSchema.parse(body);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Get admin role
    const adminRole = await prisma.role.findUnique({
      where: { slug: validatedData.roleSlug },
    });

    if (!adminRole) {
      return NextResponse.json(
        { error: 'Admin role not found. Please run database seed.' },
        { status: 500 }
      );
    }

    // Get platform organization
    const platformOrg = await prisma.organization.findUnique({
      where: { slug: 'platform' },
    });

    if (!platformOrg) {
      return NextResponse.json(
        { error: 'Platform organization not found. Please run database seed.' },
        { status: 500 }
      );
    }

    // Create user without password (will be set when accepting invitation)
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        name: validatedData.name,
        passwordHash: null, // Will be set when accepting invitation
        emailVerified: null,
      },
    });

    // Link user to platform organization with admin role (pending)
    await prisma.organizationUser.create({
      data: {
        userId: user.id,
        organizationId: platformOrg.id,
        roleId: adminRole.id,
        status: 'ACTIVE', // Or 'PENDING' if you want to require acceptance
        invitedBy: payload.userId, // Track who invited this admin
      },
    });

    // Create invitation token
    const { token: invitationToken } = await createVerificationToken(
      user.id,
      VerificationType.ADMIN_INVITATION,
      168 // 7 days expiry
    );

    // Generate invitation link
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
    const invitationLink = `${baseUrl}/auth/accept-invitation?token=${invitationToken}&type=admin`;

    // Send invitation email
    try {
      const template = getAdminInvitationTemplate({
        name: validatedData.name,
        invitationLink,
        invitedBy: payload.name || payload.email,
      });

      await sendEmail({
        to: validatedData.email,
        subject: 'Admin Account Invitation',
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
      message: 'Admin invitation sent successfully',
      data: {
        userId: user.id,
        email: user.email,
      },
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Admin invitation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send admin invitation' },
      { status: 500 }
    );
  }
}

