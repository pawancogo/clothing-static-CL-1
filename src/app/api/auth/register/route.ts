// User Registration API
// POST /api/auth/register

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { registerSchema } from '@/lib/validations/auth';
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
    const validatedData = registerSchema.parse(body);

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

    // Hash password
    const passwordHash = await bcrypt.hash(validatedData.password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        name: validatedData.name,
        passwordHash,
        phone: validatedData.phone,
        emailVerified: null, // Will be set after verification
      },
    });

    // Create verification token
    const { token, code } = await createVerificationToken(
      user.id,
      VerificationType.EMAIL_VERIFICATION,
      24 // 24 hours expiry
    );

    // Generate verification link
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
    const verificationLink = `${baseUrl}/auth/verify/link?token=${token}`;

    // Send verification email
    try {
      const template = getEmailVerificationTemplate({
        name: user.name || user.email,
        verificationLink,
        verificationCode: code,
      });

      await sendEmail({
        to: user.email,
        subject: 'Verify Your Email Address',
        html: template.html,
        text: template.text,
      });
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Continue even if email fails - user can request resend
    }

    // Generate JWT token and log user in
    const roles = await getUserRoles(user.id);
    const authToken = await generateToken(user.id);
    const cookieName = getAuthCookieName(roles);

    // Create response with success message
    const response = NextResponse.json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      requiresVerification: true,
      email: user.email,
    });

    // Clear all other auth cookies to ensure only one session
    const clearOptions = getClearCookieOptions();
    response.cookies.set(COOKIE_NAMES.USER, '', clearOptions);
    response.cookies.set(COOKIE_NAMES.SUPPLIER, '', clearOptions);
    response.cookies.set(COOKIE_NAMES.ADMIN, '', clearOptions);

    // Set the user auth cookie to log user in
    if (authToken && cookieName) {
      const cookieOptions = getAuthCookieOptions();
      response.cookies.set(cookieName, authToken, cookieOptions);
    }

    return response;
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Registration error:', error);
    return NextResponse.json(
      { error: error.message || 'Registration failed' },
      { status: 500 }
    );
  }
}

