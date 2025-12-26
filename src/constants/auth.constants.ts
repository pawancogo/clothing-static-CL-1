/**
 * Authentication Constants
 * All authentication-related constants in one place
 */

// Cookie Names
export const AUTH_COOKIE_NAMES = {
  USER: 'auth-token-user',
  SUPPLIER: 'auth-token-supplier',
  ADMIN: 'auth-token-admin',
} as const;

// JWT Configuration
export const JWT_CONFIG = {
  EXPIRES_IN: '30d', // 30 days
  SECRET_ENV_KEY: 'NEXTAUTH_SECRET',
  FALLBACK_SECRET: 'fallback-secret-change-in-production',
} as const;

// Cookie Configuration
export const COOKIE_CONFIG = {
  HTTP_ONLY: true,
  SECURE: process.env.NODE_ENV === 'production',
  SAME_SITE: 'lax' as const,
  MAX_AGE: 30 * 24 * 60 * 60, // 30 days in seconds
  PATH: '/',
} as const;

// Session Priority (for token selection)
export const SESSION_PRIORITY = ['admin', 'supplier', 'user'] as const;

// Email Verification
export const EMAIL_VERIFICATION = {
  CODE_LENGTH: 6,
  TOKEN_EXPIRY_HOURS: 24,
} as const;

// Password reset configuration
export const PASSWORD_RESET = {
  TOKEN_EXPIRY_HOURS: 1, // Links/codes expire after 1 hour
} as const;

// Password Requirements
export const PASSWORD_REQUIREMENTS = {
  MIN_LENGTH: 8,
} as const;

// Error Messages
export const AUTH_ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  EMAIL_NOT_VERIFIED: 'Please verify your email before logging in',
  TOKEN_EXPIRED: 'Token has expired',
  TOKEN_INVALID: 'Invalid or expired token',
  TOKEN_ALREADY_USED: 'Token has already been used',
  USER_NOT_FOUND: 'User not found',
  EMAIL_EXISTS: 'User with this email already exists',
  PASSWORD_REQUIRED: 'Password is required',
  EMAIL_REQUIRED: 'Email is required',
  ACCOUNT_TYPE_MISMATCH: 'This account cannot sign in with the selected option',
  SUPPLIER_NOT_APPROVED: 'Your supplier account is awaiting admin approval',
  SUPPLIER_ORG_REQUIRED: 'Supplier account is missing an organization',
} as const;

