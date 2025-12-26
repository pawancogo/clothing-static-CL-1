'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Lock } from 'lucide-react';
import { PASSWORD_REQUIREMENTS } from '@/constants/auth.constants';
import { Input } from '@/components/ui';

type AccountType = 'customer' | 'supplier' | 'admin';
type ResetMode = 'link' | 'code';

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryToken = searchParams?.get('token') || '';
  const queryAccountType = (searchParams?.get('accountType') as AccountType) || 'customer';

  const [mode, setMode] = useState<ResetMode>(queryToken ? 'link' : 'code');
  const [tokenInput, setTokenInput] = useState(queryToken);
  const [codeInput, setCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (queryToken && !tokenInput) {
      setTokenInput(queryToken);
    }
  }, [queryToken, tokenInput]);

  const accountLabel = useMemo(() => {
    switch (queryAccountType) {
      case 'admin':
        return 'admin';
      case 'supplier':
        return 'supplier';
      default:
        return 'customer';
    }
  }, [queryAccountType]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < PASSWORD_REQUIREMENTS.MIN_LENGTH) {
      setError(`Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const payload: Record<string, string> = { password: newPassword };
    if (mode === 'link') {
      if (!tokenInput.trim()) {
        setError('Reset token is required');
        return;
      }
      payload.token = tokenInput.trim();
    } else {
      if (!codeInput.trim()) {
        setError('Verification code is required');
        return;
      }
      payload.code = codeInput.trim();
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Unable to reset password');
        return;
      }

      setSuccess(data.message || 'Password updated successfully');
      setNewPassword('');
      setConfirmPassword('');
      setCodeInput('');
      
      // Automatically redirect to login page after 2 seconds
      setTimeout(() => {
        router.push(`/auth/login?accountType=${accountLabel}`);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-xl space-y-10">
        <div className="text-center">
          <Lock className="mx-auto h-12 w-12 text-indigo-600" />
          <h1 className="mt-4 text-3xl font-semibold text-gray-900">Create a new password</h1>
          <p className="mt-2 text-sm text-gray-600">
            Securely reset your {accountLabel} password using the link or verification code we emailed
            you.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('link')}
              className={`rounded-xl border px-3 py-2 text-left ${
                mode === 'link'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 text-gray-600'
              } ${!queryToken && !tokenInput ? 'opacity-80' : ''}`}
            >
              <p className="text-sm font-semibold">Use email link</p>
              <p className="text-xs text-gray-500">Paste the secure link token</p>
            </button>
            <button
              type="button"
              onClick={() => setMode('code')}
              className={`rounded-xl border px-3 py-2 text-left ${
                mode === 'code'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              <p className="text-sm font-semibold">Use verification code</p>
              <p className="text-xs text-gray-500">Enter the 6-digit fallback code</p>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {success && (
              <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-500" />
                <div>
                  <p>{success}</p>
                  <p className="mt-1 text-xs text-green-600">
                    Redirecting to login page...
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push(`/auth/login?accountType=${accountLabel}`)}
                    className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    Continue to login now
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {mode === 'link' ? (
              <div className="space-y-2">
                <label htmlFor="token" className="text-sm font-medium text-gray-700">
                  Reset token
                </label>
                <textarea
                  id="token"
                  rows={3}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  placeholder="Paste the token included in your email link"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                />
                <p className="text-xs text-gray-500">
                  If you clicked the email link directly, this token will be filled automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <label htmlFor="code" className="text-sm font-medium text-gray-700">
                  6-digit verification code
                </label>
                <Input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="w-full tracking-[0.5em]"
                  placeholder="000000"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/[^\d]/g, ''))}
                />
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="newPassword" className="text-sm font-medium text-gray-700">
                  New password
                </label>
                <Input
                  id="newPassword"
                  type="password"
                  required
                  className="w-full"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
                  Confirm password
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  className="w-full"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <p className="text-xs text-gray-500">
              Password must be at least {PASSWORD_REQUIREMENTS.MIN_LENGTH} characters and cannot match
              your previous password.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Updating password…' : 'Update password'}
            </button>
          </form>
        </div>

        <div className="text-center text-sm">
          <Link href={`/auth/login?accountType=${accountLabel}`} className="font-medium text-indigo-600 hover:text-indigo-500">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

