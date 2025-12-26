import { NextRequest, NextResponse } from 'next/server';
import { VerificationType } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { PASSWORD_RESET } from '@/constants/auth.constants';
import { forgotPasswordSchema } from '@/schemas/auth.schema';
import { getUserRoles } from '@/lib/auth/permissions';
import { userHasAdminRole, userHasSupplierRole } from '@/lib/auth/roles';
import { createVerificationToken } from '@/lib/email/verification';
import { sendEmail } from '@/lib/email/smtp';
import { getPasswordResetTemplate } from '@/lib/email/templates';

export const dynamic = 'force-dynamic';

const GENERIC_SUCCESS_RESPONSE = {
  success: true,
  message: 'If an account matches these details, we just emailed password reset instructions.',
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, accountType } = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(GENERIC_SUCCESS_RESPONSE);
    }

    const roles = await getUserRoles(user.id);
    const isAdmin = userHasAdminRole(roles);
    const isSupplier = userHasSupplierRole(roles);
    const isCustomer = !isAdmin && !isSupplier;

    const matchesAccountType =
      (accountType === 'admin' && isAdmin) ||
      (accountType === 'supplier' && isSupplier) ||
      (accountType === 'customer' && isCustomer);

    if (!matchesAccountType) {
      return NextResponse.json(GENERIC_SUCCESS_RESPONSE);
    }

    await prisma.verificationToken.deleteMany({
      where: {
        userId: user.id,
        type: VerificationType.PASSWORD_RESET,
      },
    });

    const { token, code } = await createVerificationToken(
      user.id,
      VerificationType.PASSWORD_RESET,
      PASSWORD_RESET.TOKEN_EXPIRY_HOURS
    );

    const baseUrl =
      process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100';
    const resetLink = `${baseUrl}/auth/reset-password?token=${token}&accountType=${accountType}`;

    try {
      const template = getPasswordResetTemplate({
        name: user.name || user.email,
        resetLink,
        verificationCode: code,
        accountType,
        expiresInHours: PASSWORD_RESET.TOKEN_EXPIRY_HOURS,
      });

      await sendEmail({
        to: user.email,
        subject: 'Reset Your Password',
        html: template.html,
        text: template.text,
      });
    } catch (emailError) {
      console.error('Failed to send password reset email:', emailError);
      return NextResponse.json(
        { success: false, error: 'Failed to send password reset email' },
        { status: 500 }
      );
    }

    return NextResponse.json(GENERIC_SUCCESS_RESPONSE);
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Forgot password error:', error);
    return NextResponse.json(
      { success: false, error: 'Unable to process password reset request' },
      { status: 500 }
    );
  }
}

