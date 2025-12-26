/**
 * Authentication Actions
 * Server actions for authentication operations
 */

'use server';

import { prisma } from '@/lib/db/prisma';
import { generateToken } from '@/lib/auth/jwt';
import { getOrganizationId, getUserRoles } from '@/lib/auth/permissions';
import { userHasAdminRole, userHasSupplierRole } from '@/lib/auth/roles';
import { getAuthCookieName } from '@/lib/auth/cookie-names';
import { AUTH_ERROR_MESSAGES } from '@/constants/auth.constants';
import * as bcrypt from 'bcryptjs';
import type { LoginInput, RegisterInput } from '@/schemas/auth.schema';
import type { ApiResponse } from '@/types/api.types';

export interface LoginResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    name: string | null;
  };
  requiresVerification?: boolean;
  email?: string;
  error?: string;
  cookieName?: string;
  token?: string;
}

/**
 * Authenticate user with email and password
 */
export async function authenticateUser(
  input: LoginInput
): Promise<LoginResult> {
  try {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    // Check if user has password
    if (!user.passwordHash) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(input.password, user.passwordHash);

    if (!isValidPassword) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    // Get user roles and organization
    const organizationId = await getOrganizationId(user.id);
    const roles = await getUserRoles(user.id, organizationId);
    const isSupplier = userHasSupplierRole(roles);
    const isAdmin = userHasAdminRole(roles);
    const isCustomer = !isAdmin && !isSupplier;

    // Enforce persona selection - show generic error for security
    if (input.accountType === 'customer' && !isCustomer) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    if (input.accountType === 'supplier' && !isSupplier) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    if (input.accountType === 'admin' && !isAdmin) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    // Check email verification
    if (!user.emailVerified) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.EMAIL_NOT_VERIFIED,
        requiresVerification: true,
        email: user.email,
      };
    }

    if (input.accountType === 'supplier') {
      if (!organizationId) {
        return {
          success: false,
          error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
        };
      }

      // Allow login even if organization is pending approval
      // The organizationApproved flag in session will be used to restrict operations
      const organization = await prisma.organization.findUnique({
        where: { id: organizationId },
        select: { onboardingStatus: true, status: true },
      });

      if (!organization) {
        return {
          success: false,
          error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
        };
      }
    }

    // Generate token for verified users
    const token = await generateToken(user.id);
    const cookieName = getAuthCookieName(roles);

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      token,
      cookieName,
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return {
      success: false,
      error: AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
    };
  }
}

/**
 * Register a new user
 */
export async function registerUser(
  input: RegisterInput
): Promise<{
  success: boolean;
  user?: {
    id: string;
    email: string;
    name: string | null;
  };
  requiresVerification?: boolean;
  email?: string;
  error?: string;
  token?: string;
}> {
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      return {
        success: false,
        error: AUTH_ERROR_MESSAGES.EMAIL_EXISTS,
      };
    }

    // Hash password
    const passwordHash = await bcrypt.hash(input.password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash,
        phone: input.phone,
        emailVerified: null, // Will be set after verification
      },
    });

    // Generate token for auto-login
    const token = await generateToken(user.id);

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      requiresVerification: true,
      email: user.email,
      token,
    };
  } catch (error) {
    console.error('Registration error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Registration failed',
    };
  }
}


