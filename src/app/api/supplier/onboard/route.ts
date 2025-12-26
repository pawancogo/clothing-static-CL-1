// Supplier Onboarding API
// POST /api/supplier/onboard

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { supplierOnboardingSchema } from '@/lib/validations/auth';
import * as bcrypt from 'bcryptjs';
import { createVerificationToken } from '@/lib/email/verification';
import { sendEmail } from '@/lib/email/smtp';
import { getEmailVerificationTemplate } from '@/lib/email/templates';
import { VerificationType } from '@prisma/client';
import { COOKIE_NAMES, getAuthCookieName, getAuthCookieOptions, getClearCookieOptions } from '@/lib/auth/cookie-names';
import { generateToken } from '@/lib/auth/jwt';
import { getUserRoles } from '@/lib/auth/permissions';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = supplierOnboardingSchema.parse(body);

    // Check if organization slug already exists
    const existingOrg = await prisma.organization.findUnique({
      where: { slug: validatedData.organizationSlug },
    });

    if (existingOrg) {
      return NextResponse.json(
        { error: 'Organization with this slug already exists' },
        { status: 400 }
      );
    }

    // Check if owner email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.ownerEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Get supplier owner role
    const supplierOwnerRole = await prisma.role.findUnique({
      where: { slug: 'supplier-owner' },
    });

    if (!supplierOwnerRole) {
      return NextResponse.json(
        { error: 'Supplier owner role not found. Please run database seed.' },
        { status: 500 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(validatedData.ownerPassword, 10);

    // Create organization and user in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: validatedData.organizationName,
          slug: validatedData.organizationSlug,
          description: validatedData.description,
          website: validatedData.website || undefined,
          email: validatedData.email,
          phone: validatedData.phone,
          address: validatedData.address,
          city: validatedData.city,
          state: validatedData.state,
          country: validatedData.country,
          pincode: validatedData.pincode,
          taxId: validatedData.taxId,
          gstNumber: validatedData.gstNumber,
          status: 'PENDING', // Requires admin approval
          onboardingStatus: 'PENDING',
          commissionRate: 0.10, // Default 10%
        },
      });

      // Create owner user
      const user = await tx.user.create({
        data: {
          email: validatedData.ownerEmail,
          name: validatedData.ownerName,
          passwordHash,
          phone: validatedData.ownerPhone,
          emailVerified: null, // Will be verified via email
        },
      });

      // Link user to organization with supplier owner role
      await tx.organizationUser.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          roleId: supplierOwnerRole.id,
          status: 'ACTIVE',
        },
      });

      return { organization, user };
    });

    // Create verification token and send email
    const { token, code } = await createVerificationToken(
      result.user.id,
      VerificationType.EMAIL_VERIFICATION,
      24 // 24 hours expiry
    );

    // Generate verification link
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
    const verificationLink = `${baseUrl}/auth/verify/link?token=${token}`;

    // Send verification email
    try {
      const template = getEmailVerificationTemplate({
        name: result.user.name || result.user.email,
        verificationLink,
        verificationCode: code,
      });

      await sendEmail({
        to: result.user.email,
        subject: 'Verify Your Supplier Email Address',
        html: template.html,
        text: template.text,
      });
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Continue even if email fails - user can request resend
    }

    // Generate JWT token and log user in
    const roles = await getUserRoles(result.user.id, result.organization.id);
    const authToken = await generateToken(result.user.id);
    const cookieName = getAuthCookieName(roles);

    // Create response with success message
    const response = NextResponse.json({
      success: true,
      message: 'Supplier onboarding request submitted successfully. Your account is pending admin approval.',
      data: {
        organizationId: result.organization.id,
        organizationName: result.organization.name,
        userId: result.user.id,
        status: 'PENDING',
      },
      requiresVerification: true,
      email: result.user.email,
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
    });

    // Clear all other auth cookies to ensure only one session
    const clearOptions = getClearCookieOptions();
    response.cookies.set(COOKIE_NAMES.USER, '', clearOptions);
    response.cookies.set(COOKIE_NAMES.SUPPLIER, '', clearOptions);
    response.cookies.set(COOKIE_NAMES.ADMIN, '', clearOptions);

    // Set the supplier auth cookie to log user in
    if (authToken && cookieName) {
      const cookieOptions = getAuthCookieOptions();
      response.cookies.set(cookieName, authToken, cookieOptions);
    }

    return response;
  } catch (error: any) {
    if (error.name === 'ZodError') {
      const topMessage = error.issues?.[0]?.message;
      return NextResponse.json(
        {
          error: topMessage || 'Validation failed',
          details: error.issues,
        },
        { status: 400 }
      );
    }

    console.error('Supplier onboarding error:', error);
    return NextResponse.json(
      { error: error.message || 'Supplier onboarding failed' },
      { status: 500 }
    );
  }
}

