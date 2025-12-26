// Client-side authentication utilities
// For use in React components and client-side code

export interface User {
  id: string;
  email: string;
  name: string | null;
  organizationId?: string;
  roles: string[];
  emailVerified: Date | null;
  requiresVerification?: boolean;
}

export interface AuthSession {
  authenticated: boolean;
  user: User | null;
  error?: string;
}

/**
 * Get current session from API
 */
export async function getSession(): Promise<AuthSession> {
  try {
    const response = await fetch('/api/auth/session', {
      credentials: 'include', // Include cookies
    });

    if (!response.ok) {
      return {
        authenticated: false,
        user: null,
      };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    return {
      authenticated: false,
      user: null,
      error: 'Failed to fetch session',
    };
  }
}

/**
 * Login user
 */
export async function login(
  email: string,
  password: string,
  accountType: 'customer' | 'supplier' | 'admin'
): Promise<{
  success: boolean;
  error?: string;
  user?: any;
  requiresVerification?: boolean;
  email?: string;
}> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies
      body: JSON.stringify({ email, password, accountType }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Preserve email verification error, but use generic message for all other errors
      const errorMessage = data.requiresVerification
        ? data.error || 'Please verify your email before logging in'
        : 'Incorrect email or password';

      return {
        success: false,
        error: errorMessage,
        requiresVerification: data.requiresVerification,
        email: data.email || email,
      };
    }

    return {
      success: true,
      user: data.user,
    };
  } catch (error: any) {
    return {
      success: false,
      error: 'Incorrect email or password',
    };
  }
}

/**
 * Logout user
 */
export async function logout(): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include', // Include cookies
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Logout failed',
      };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Logout failed',
    };
  }
}

/**
 * Resend email verification link
 */
export async function resendVerification(email: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Failed to resend verification email',
      };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to resend verification email',
    };
  }
}

/**
 * Verify email using 6-digit code
 */
export async function verifyEmailCode(
  code: string,
  options?: { loginOnVerify?: boolean }
): Promise<{ success: boolean; error?: string; authenticated?: boolean }> {
  try {
    const response = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies
      body: JSON.stringify({
        code,
        loginOnVerify: options?.loginOnVerify ?? false,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Invalid verification code',
      };
    }

    return {
      success: true,
      authenticated: data.authenticated,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Verification failed',
    };
  }
}

/**
 * Verify email using token (from link)
 */
export async function verifyEmailToken(token: string): Promise<{ success: boolean; error?: string; authenticated?: boolean }> {
  try {
    const response = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies
      body: JSON.stringify({ token }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Email verification failed',
      };
    }

    return {
      success: true,
      authenticated: data.authenticated,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Email verification failed',
    };
  }
}

