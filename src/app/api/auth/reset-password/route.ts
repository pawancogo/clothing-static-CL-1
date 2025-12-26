import { NextRequest, NextResponse } from 'next/server';
import { VerificationType } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db/prisma';
import { resetPasswordSchema } from '@/schemas/auth.schema';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, code, password } = resetPasswordSchema.parse(body);

    const verificationToken = await prisma.verificationToken.findFirst({
      where: token
        ? { token }
        : {
            code,
            type: VerificationType.PASSWORD_RESET,
          },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!verificationToken || verificationToken.type !== VerificationType.PASSWORD_RESET) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired password reset token' },
        { status: 400 }
      );
    }

    if (verificationToken.usedAt) {
      return NextResponse.json(
        { success: false, error: 'This reset link has already been used' },
        { status: 400 }
      );
    }

    if (verificationToken.expiresAt < new Date()) {
      return NextResponse.json(
        { success: false, error: 'This reset link has expired' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: verificationToken.userId },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Account no longer exists' },
        { status: 400 }
      );
    }

    if (user.passwordHash) {
      const isSamePassword = await bcrypt.compare(password, user.passwordHash);
      if (isSamePassword) {
        return NextResponse.json(
          { success: false, error: 'Please choose a different password' },
          { status: 400 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.verificationToken.update({
        where: { id: verificationToken.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: 'Your password has been updated. You can now sign in with the new password.',
    });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Reset password error:', error);
    return NextResponse.json(
      { success: false, error: 'Unable to reset password. Please try again.' },
      { status: 500 }
    );
  }
}

