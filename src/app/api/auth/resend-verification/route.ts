// Resend Email Verification API
// POST /api/auth/resend-verification

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { createVerificationToken } from '@/lib/email/verification';
import { sendEmail } from '@/lib/email/smtp';
import { getEmailVerificationTemplate } from '@/lib/email/templates';
import { VerificationType } from '@prisma/client';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const resendSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = resendSchema.parse(body);

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists
      return NextResponse.json({
        success: true,
        message: 'If an account exists with this email, a verification link has been sent.',
      });
    }

    // Check if already verified
    if (user.emailVerified) {
      return NextResponse.json(
        { error: 'Email is already verified' },
        { status: 400 }
      );
    }

    // Create new verification token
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
      return NextResponse.json(
        { error: 'Failed to send verification email' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Verification email sent successfully',
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Resend verification error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to resend verification email' },
      { status: 500 }
    );
  }
}

