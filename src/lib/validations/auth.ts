// Authentication Validation Schemas
// Zod schemas for user registration and onboarding

import { z } from 'zod';
import { ADMIN_ROLE_SLUGS } from '@/lib/auth/roles';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required').optional(),
  code: z.string().regex(/^\d{6}$/, 'Verification code must be 6 digits').optional(),
  loginOnVerify: z.boolean().optional(),
}).refine((data) => data.token || data.code, {
  message: 'Verification code or token is required',
  path: ['code'],
});

export const supplierOnboardingSchema = z.object({
  // Organization details
  organizationName: z.string().min(2, 'Organization name is required'),
  organizationSlug: z.string().min(2, 'Organization slug is required').regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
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
  ownerPassword: z.string().min(8, 'Password must be at least 8 characters'),
  ownerPhone: z.string().optional(),
});

export const adminOnboardingSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const supplierInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
  roleId: z.string().uuid('Invalid role ID'),
});

export const adminInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
  roleSlug: z.enum(ADMIN_ROLE_SLUGS),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type SupplierOnboardingInput = z.infer<typeof supplierOnboardingSchema>;
export type AdminOnboardingInput = z.infer<typeof adminOnboardingSchema>;
export type SupplierInvitationInput = z.infer<typeof supplierInvitationSchema>;
export type AdminInvitationInput = z.infer<typeof adminInvitationSchema>;

