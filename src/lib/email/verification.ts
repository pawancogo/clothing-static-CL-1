// Email Verification Utilities
// Handles verification token generation and validation

import { prisma } from '@/lib/db/prisma';
import { randomBytes } from 'crypto';
import { VerificationType } from '@prisma/client';

const VERIFICATION_CODE_LENGTH = 6;

/**
 * Generate a secure verification token
 */
export function generateVerificationToken(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Generate a numeric verification code (OTP)
 */
export function generateVerificationCode(): string {
  const min = Math.pow(10, VERIFICATION_CODE_LENGTH - 1); // 100000
  const max = Math.pow(10, VERIFICATION_CODE_LENGTH) - 1; // 999999
  return Math.floor(Math.random() * (max - min + 1) + min).toString();
}

export interface VerificationTokenResult {
  token: string;
  code: string;
}

/**
 * Create verification token in database
 */
export async function createVerificationToken(
  userId: string,
  type: VerificationType,
  expiresInHours: number = 24
): Promise<VerificationTokenResult> {
  const token = generateVerificationToken();
  const code = generateVerificationCode();
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + expiresInHours);

  await prisma.verificationToken.create({
    data: {
      userId,
      token,
      code,
      type,
      expiresAt,
    },
  });

  return { token, code };
}

/**
 * Verify and consume verification token
 */
export async function verifyToken(
  token: string,
  type: VerificationType,
  options?: { consume?: boolean }
): Promise<{ valid: boolean; userId?: string; error?: string; alreadyVerified?: boolean }> {
  const verificationToken = await prisma.verificationToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!verificationToken) {
    return { valid: false, error: 'Invalid verification token' };
  }

  if (verificationToken.type !== type) {
    return { valid: false, error: 'Token type mismatch' };
  }

  // Check if email is already verified - if so, return success without marking token as used
  if (verificationToken.user.emailVerified) {
    return { valid: true, userId: verificationToken.userId, alreadyVerified: true };
  }

  if (verificationToken.usedAt) {
    // Token was used but email might not be verified yet - check user status
    if (verificationToken.user.emailVerified) {
      return { valid: true, userId: verificationToken.userId, alreadyVerified: true };
    }
    return { valid: false, error: 'Token has already been used' };
  }

  if (verificationToken.expiresAt < new Date()) {
    return { valid: false, error: 'Token has expired' };
  }

  const shouldConsume = options?.consume !== false;

  // Mark token as used when requested
  if (shouldConsume) {
    await prisma.verificationToken.update({
      where: { id: verificationToken.id },
      data: { usedAt: new Date() },
    });
  }

  return { valid: true, userId: verificationToken.userId };
}

/**
 * Verify and consume verification token using numeric code
 */
export async function verifyTokenByCode(
  code: string,
  type: VerificationType
): Promise<{ valid: boolean; userId?: string; error?: string; alreadyVerified?: boolean }> {
  const verificationToken = await prisma.verificationToken.findFirst({
    where: {
      code,
      type,
    },
    include: {
      user: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (!verificationToken) {
    return { valid: false, error: 'Invalid verification code' };
  }

  // Check if email is already verified - if so, return success without marking token as used
  if (verificationToken.user.emailVerified) {
    return { valid: true, userId: verificationToken.userId, alreadyVerified: true };
  }

  if (verificationToken.usedAt) {
    // Token was used but email might not be verified yet - check user status
    if (verificationToken.user.emailVerified) {
      return { valid: true, userId: verificationToken.userId, alreadyVerified: true };
    }
    return { valid: false, error: 'Verification code has already been used' };
  }

  if (verificationToken.expiresAt < new Date()) {
    return { valid: false, error: 'Verification code has expired' };
  }

  // Mark token as used
  await prisma.verificationToken.update({
    where: { id: verificationToken.id },
    data: { usedAt: new Date() },
  });

  return { valid: true, userId: verificationToken.userId };
}

/**
 * Clean up expired tokens (can be run as a cron job)
 */
export async function cleanupExpiredTokens(): Promise<number> {
  const result = await prisma.verificationToken.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  });

  return result.count;
}

