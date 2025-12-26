'use client';

// Accept Invitation Page
// Allows invited admins to set their password and complete account setup

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, FormEvent } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui';

export default function AcceptInvitationClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [user, setUser] = useState<{ email: string; name?: string } | null>(null);
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
    name: '',
  });

  const tokenExpired = error?.toLowerCase().includes('expired');
  const friendlyError = tokenExpired
    ? 'This invitation link has expired. Please ask your administrator to resend your invite.'
    : error;

  const tokenParam = searchParams.get('token');
  const typeParam = searchParams.get('type');

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      } catch {
        // ignore logout failures
      }

      if (!tokenParam || typeParam !== 'admin') {
        if (!cancelled) {
          setError('Invalid invitation link');
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/auth/accept-invitation?token=${encodeURIComponent(tokenParam)}&type=${typeParam}`);
        const data = await res.json();
        if (!cancelled) {
          if (res.ok && data.valid) {
            setUser(data.user);
            setFormData((prev) => ({ ...prev, name: data.user.name || '' }));
          } else {
            setError(data.error || 'Invalid or expired invitation link');
          }
        }
      } catch (err) {
        console.error('Error verifying invitation:', err);
        if (!cancelled) {
          setError('Failed to verify invitation link');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [tokenParam, typeParam]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setSubmitting(false);
      return;
    }

    // Validate password strength
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      setSubmitting(false);
      return;
    }

    try {
      const token = searchParams.get('token');
      const response = await fetch('/api/auth/accept-invitation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          password: formData.password,
          name: formData.name || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to accept invitation');
        return;
      }

      // Redirect to admin dashboard
      router.push('/admin');
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-4 text-gray-600">Verifying invitation...</div>
        </div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
          <div className="mb-4 text-center">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">Invalid Invitation</h1>
            <p className="text-gray-600">{friendlyError}</p>
          </div>
          <div className="text-center space-y-2">
            <Link
              href="/auth/login"
              className="text-indigo-600 hover:text-indigo-500"
            >
              Go to login
            </Link>
            {tokenExpired && (
              <p className="text-xs text-gray-500">
                Contact your administrator and ask them to resend your invitation email.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900">
            Accept Admin Invitation
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Set your password to complete your admin account setup
          </p>
          {user && (
            <p className="mt-1 text-center text-sm text-gray-500">
              {user.email}
            </p>
          )}
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-800">{friendlyError}</div>
            </div>
          )}

          <div className="space-y-4 rounded-md shadow-sm">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <Input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="mt-1"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="mt-1"
                placeholder="Enter password (min 8 characters)"
                minLength={8}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                Confirm Password
              </label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="mt-1"
                placeholder="Confirm password"
                minLength={8}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="group relative flex w-full justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
            >
              {submitting ? 'Accepting...' : 'Accept Invitation'}
            </button>
          </div>

          <div className="text-center text-sm">
            <Link
              href="/auth/login"
              className="font-medium text-indigo-600 hover:text-indigo-500"
            >
              Already have an account? Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}


