'use client';

// Verify Email Page
// Guides users through email verification and allows OTP entry + resend

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, FormEvent } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { resendVerification, verifyEmailCode } from '@/lib/auth/client';
import { userHasSupplierRole, userHasAdminRole } from '@/lib/auth/roles';

type AccountType = 'admin' | 'supplier' | 'customer' | 'user';

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, authenticated, loading, refresh } = useAuth();
  const searchParamsString = searchParams.toString();
  const emailFromQuery = searchParams.get('email') || '';
  const typeFromQuery = (searchParams.get('type') || 'user') as AccountType;
  const [email, setEmail] = useState(user?.email || emailFromQuery);

  const derivedAccountType: AccountType = useMemo(() => {
    if (user?.roles && userHasAdminRole(user.roles)) return 'admin';
    if (user?.roles && userHasSupplierRole(user.roles)) return 'supplier';
    return typeFromQuery;
  }, [user?.roles, typeFromQuery]);

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    } else if (emailFromQuery) {
      setEmail(emailFromQuery);
    }
  }, [user?.email, emailFromQuery]);

  // Simple: Allow verification page to be accessed without authentication
  // User might be verifying after account creation (already logged in) or after login

  const typeConfig: Record<AccountType, { heading: string; description: string; resendContext: string }> = {
    admin: {
      heading: 'Verify your admin email',
      description: 'Enter the code we sent to unlock the admin console.',
      resendContext: 'admin',
    },
    supplier: {
      heading: 'Verify your supplier email',
      description: 'Enter the 6-digit code to access your supplier dashboard.',
      resendContext: 'supplier',
    },
    customer: {
      heading: 'Verify your email',
      description: 'Enter the verification code we sent to complete your signup.',
      resendContext: 'account',
    },
    user: {
      heading: 'Verify your email',
      description: 'Enter the verification code we sent to complete your signup.',
      resendContext: 'account',
    },
  };

  const { heading, description, resendContext } = typeConfig[derivedAccountType] ?? typeConfig.user;
  const dashboardRoute = useMemo(() => {
    if (derivedAccountType === 'admin') return '/admin';
    if (derivedAccountType === 'supplier') return '/supplier';
    return '/';
  }, [derivedAccountType]);

  // If user is already verified and authenticated, redirect to dashboard
  useEffect(() => {
    if (!loading && authenticated && user?.emailVerified) {
      router.replace(dashboardRoute);
    }
  }, [loading, authenticated, user?.emailVerified, dashboardRoute, router]);

  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [verifyMessage, setVerifyMessage] = useState('');
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');
  const [resendLoading, setResendLoading] = useState(false);

  const handleOtpChange = (value: string) => {
    const numeric = value.replace(/\D/g, '').slice(0, 6);
    setOtp(numeric);
  };

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otp.length !== 6) {
      setVerifyStatus('error');
      setVerifyMessage('Please enter the 6-digit code from your email');
      return;
    }

    setVerifying(true);
    setVerifyStatus('idle');
    setVerifyMessage('');

    const result = await verifyEmailCode(otp, { loginOnVerify: true });

    if (result.success) {
      setVerifyStatus('success');
      setVerifyMessage('Email verified! Redirecting you to your dashboard...');
      
      // Refresh auth state so header shows logged-in user immediately
      await refresh();
      
      // Simple redirect - cookie is already set by API
      setTimeout(() => {
        window.location.href = dashboardRoute;
      }, 1000);
    } else {
      setVerifyStatus('error');
      setVerifyMessage(result.error || 'Invalid verification code. Try again.');
    }

    setVerifying(false);
  };

  const handleResend = async () => {
    if (!email) {
      setResendStatus('error');
      setResendMessage('Please enter your email address');
      return;
    }

    setResendLoading(true);
    setResendStatus('idle');
    setResendMessage('');

    const result = await resendVerification(email);

    if (result.success) {
      setResendStatus('success');
      setResendMessage('A new verification code has been sent. Please check your inbox.');
    } else {
      setResendStatus('error');
      setResendMessage(result.error || 'Failed to send verification email');
    }

    setResendLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {heading}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {description}
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleVerify}>
          <label className="block text-sm font-medium text-gray-700">
            Verification code
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={otp}
            onChange={(e) => handleOtpChange(e.target.value)}
            placeholder="Enter 6-digit code"
            className="text-center tracking-[0.4em] text-lg appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-400 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={verifying || otp.length !== 6}
            className="w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {verifying ? 'Verifying...' : 'Verify & Continue'}
          </button>
          {verifyStatus !== 'idle' && (
            <div
              className={`rounded-md p-4 text-sm ${
                verifyStatus === 'success'
                  ? 'bg-green-50 text-green-800'
                  : 'bg-red-50 text-red-800'
              }`}
            >
              {verifyMessage}
            </div>
          )}
        </form>

        <div className="rounded-md bg-blue-50 p-4 text-sm text-blue-800 space-y-3">
          <p>
            Need a new code for your {resendContext} email? We&apos;ll resend it to{' '}
            <span className="font-semibold">{email || 'your address'}</span>.
          </p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendLoading}
            className="w-full flex justify-center rounded-md bg-blue-600 py-2 px-4 font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {resendLoading ? 'Sending...' : 'Resend email'}
          </button>
          {resendStatus !== 'idle' && (
            <div
              className={`rounded-md p-3 text-xs ${
                resendStatus === 'success'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {resendMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


