/**
 * Authentication Schemas
 * Zod validation schemas for authentication-related operations
 */

import { z } from 'zod';
import { PASSWORD_REQUIREMENTS, EMAIL_VERIFICATION } from '@/constants/auth.constants';

// Login Schema
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  accountType: z.enum(['customer', 'supplier', 'admin']),
});

// Registration Schema
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(PASSWORD_REQUIREMENTS.MIN_LENGTH, `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
});

// Email Verification Schema
export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required').optional(),
  code: z.string().regex(new RegExp(`^\\d{${EMAIL_VERIFICATION.CODE_LENGTH}}$`), `Verification code must be ${EMAIL_VERIFICATION.CODE_LENGTH} digits`).optional(),
  loginOnVerify: z.boolean().optional(),
}).refine((data) => data.token || data.code, {
  message: 'Verification code or token is required',
  path: ['code'],
});

// Forgot Password Schema
export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  accountType: z.enum(['customer', 'supplier', 'admin']).default('customer'),
});

// Reset Password Schema
export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required').optional(),
  code: z
    .string()
    .regex(
      new RegExp(`^\\d{${EMAIL_VERIFICATION.CODE_LENGTH}}$`),
      `Reset code must be ${EMAIL_VERIFICATION.CODE_LENGTH} digits`
    )
    .optional(),
  password: z
    .string()
    .min(
      PASSWORD_REQUIREMENTS.MIN_LENGTH,
      `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`
    ),
}).refine((data) => data.token || data.code, {
  message: 'Reset token or code is required',
  path: ['token'],
});

// Supplier Onboarding Schema
export const supplierOnboardingSchema = z.object({
  // Organization details
  organizationName: z.string().min(2, 'Organization name is required'),
  organizationSlug: z.string()
    .min(2, 'Organization slug is required')
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description: z.string().optional(),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().default('India'),
  pincode: z.string().optional(),
  taxId: z.string().optional(),
  gstNumber: z.string().optional(),
  
  // Owner details
  ownerName: z.string().min(2, 'Owner name is required'),
  ownerEmail: z.string().email('Invalid email address'),
  ownerPassword: z.string().min(PASSWORD_REQUIREMENTS.MIN_LENGTH, `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`),
  ownerPhone: z.string().optional(),
});

// Admin Onboarding Schema
export const adminOnboardingSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
  password: z.string().min(PASSWORD_REQUIREMENTS.MIN_LENGTH, `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`),
});

// Supplier Invitation Schema
export const supplierInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
  roleId: z.string().uuid('Invalid role ID'),
});

// Admin Invitation Schema
export const adminInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
});

// Type Exports
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type SupplierOnboardingInput = z.infer<typeof supplierOnboardingSchema>;
export type AdminOnboardingInput = z.infer<typeof adminOnboardingSchema>;
export type SupplierInvitationInput = z.infer<typeof supplierInvitationSchema>;
export type AdminInvitationInput = z.infer<typeof adminInvitationSchema>;

