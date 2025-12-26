// Admin Onboarding API
// POST /api/admin/onboard
// Note: Super admin is created via console/seed. This is for creating additional admin users.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { adminOnboardingSchema } from '@/lib/validations/auth';
import * as bcrypt from 'bcryptjs';
import { createVerificationToken } from '@/lib/email/verification';
import { sendEmail } from '@/lib/email/smtp';
import { getEmailVerificationTemplate } from '@/lib/email/templates';
import { VerificationType } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = adminOnboardingSchema.parse(body);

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
      where: { slug: 'Superadmin' },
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

    // Hash password
    const passwordHash = await bcrypt.hash(validatedData.password, 10);

    // Create admin user and link to platform organization
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email: validatedData.email,
          name: validatedData.name,
          passwordHash,
          emailVerified: null, // Will be verified via email
        },
      });

      // Link user to platform organization with admin role
      await tx.organizationUser.create({
        data: {
          userId: user.id,
          organizationId: platformOrg.id,
          roleId: adminRole.id,
          status: 'ACTIVE',
        },
      });

      return user;
    });

    // Create verification token
    const { token, code } = await createVerificationToken(
      result.id,
      VerificationType.EMAIL_VERIFICATION,
      24 // 24 hours expiry
    );

    // Generate verification link
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
    const verificationLink = `${baseUrl}/auth/verify/link?token=${token}`;

    // Send verification email
    try {
      const template = getEmailVerificationTemplate({
        name: result.name || result.email,
        verificationLink,
        verificationCode: code,
      });

      await sendEmail({
        to: result.email,
        subject: 'Verify Your Admin Account',
        html: template.html,
        text: template.text,
      });
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Continue even if email fails
    }

    return NextResponse.json({
      success: true,
      message: 'Admin account created successfully. Please check your email to verify your account.',
      data: {
        userId: result.id,
        email: result.email,
        name: result.name,
      },
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Admin onboarding error:', error);
    return NextResponse.json(
      { error: error.message || 'Admin onboarding failed' },
      { status: 500 }
    );
  }
}

