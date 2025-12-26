'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { verifyEmailToken, getSession } from '@/lib/auth/client';
import { userHasSupplierRole, userHasAdminRole } from '@/lib/auth/roles';
import { useAuth } from '@/components/auth/AuthProvider';

type Status = 'loading' | 'success' | 'error';

export default function VerifyLinkPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Please request a new verification email.');
      return;
    }

    const verify = async () => {
      const result = await verifyEmailToken(token);
      if (result.success) {
        setStatus('success');
        
        // If authenticated, check user role to determine redirect
        if (result.authenticated) {
          // Refresh auth state to ensure session is updated
          await refresh();
          
          try {
            const session = await getSession();
            const roles = session.user?.roles || [];
            
            // Check if user is supplier or admin
            if (userHasSupplierRole(roles)) {
              setMessage('Email verified successfully! Redirecting you to your supplier dashboard...');
              setTimeout(() => {
                window.location.href = '/supplier';
              }, 1200);
            } else if (userHasAdminRole(roles)) {
              setMessage('Email verified successfully! Redirecting you to your admin dashboard...');
              setTimeout(() => {
                window.location.href = '/admin';
              }, 1200);
            } else {
              // Customer is already logged in, redirect to home page
              setMessage('Email verified successfully! Redirecting you to the home page...');
              setTimeout(() => {
                window.location.href = '/';
              }, 1200);
            }
          } catch (err) {
            // Fallback: if authenticated but session check fails, redirect to home
            // User is already logged in via cookie
            setMessage('Email verified successfully! Redirecting you to the home page...');
            setTimeout(() => {
              window.location.href = '/';
            }, 1200);
          }
        } else {
          // Not authenticated - redirect to login
          setMessage('Email verified successfully! Please sign in to continue.');
          setTimeout(() => {
            window.location.href = '/auth/login';
          }, 1800);
        }
      } else {
        setStatus('error');
        setMessage(result.error || 'Verification failed. Please request a new email.');
      }
    };

    verify();
  }, [router, searchParams, refresh]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 text-center">
        <div className="rounded-md p-6 shadow-sm border bg-white space-y-4">
          <div className="text-2xl font-semibold text-gray-900">Email Verification</div>
          <p className={`text-sm ${status === 'error' ? 'text-red-600' : 'text-gray-600'}`}>
            {message}
          </p>
          {status === 'loading' && (
            <div className="flex justify-center">
              <div className="h-8 w-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
            </div>
          )}
          {status === 'error' && (
            <div className="space-y-3">
              <Link
                href="/auth/verify"
                className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
              >
                Resend verification email
              </Link>
              <p className="text-xs text-gray-500">
                You can also copy the 6-digit code from your email and verify on the page above.
              </p>
            </div>
          )}
          {status === 'success' && (
            <p className="text-sm text-green-600">
              Hang tight—we&rsquo;re sending you to the sign-in page.
            </p>
          )}
        </div>
        <div className="text-sm text-gray-500">
          Need help? <Link href="/contact" className="text-indigo-600 hover:underline">Contact support</Link>
        </div>
      </div>
    </div>
  );
}

