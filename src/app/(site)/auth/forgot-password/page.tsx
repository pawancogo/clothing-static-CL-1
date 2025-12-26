'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Mail, ShieldQuestion } from 'lucide-react';

type AccountType = 'customer' | 'supplier' | 'admin';

const ACCOUNT_OPTIONS: Array<{ value: AccountType; label: string; helper: string }> = [
  { value: 'customer', label: 'Customer', helper: 'Shopping account' },
  { value: 'supplier', label: 'Supplier', helper: 'Supplier console' },
  { value: 'admin', label: 'Admin', helper: 'Marketplace operations' },
];

export default function ForgotPasswordPage() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const queryAccountType = searchParams?.get('accountType') as AccountType | null;
    if (queryAccountType && ['customer', 'supplier', 'admin'].includes(queryAccountType)) {
      setAccountType(queryAccountType);
    }
  }, [searchParams]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, accountType }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Unable to send password reset link');
        return;
      }

      setSuccess(
        data.message ||
          'If the email is connected to this account type, you will receive reset instructions shortly.'
      );
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <ShieldQuestion className="mx-auto h-12 w-12 text-indigo-600" />
          <h1 className="mt-4 text-3xl font-semibold text-gray-900">Forgot your password?</h1>
          <p className="mt-2 text-sm text-gray-600">
            Choose the portal you access and we&apos;ll email you secure reset instructions.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-700">Reset password for</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {ACCOUNT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setAccountType(option.value)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  accountType === option.value
                    ? 'border-indigo-500 bg-white shadow text-indigo-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                }`}
              >
                <p className="text-sm font-semibold">{option.label}</p>
                <p className="text-xs text-gray-500">{option.helper}</p>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          {success && (
            <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-500" />
              <p>{success}</p>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-gray-700">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-gray-300 px-10 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <p className="text-xs text-gray-500">
              We&apos;ll send a secure link and a backup code to this email if it matches the selected
              account type.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Sending reset link…' : 'Email reset instructions'}
          </button>
        </form>

        <div className="text-center text-sm">
          <Link href={`/auth/login?accountType=${accountType}`} className="font-medium text-indigo-600 hover:text-indigo-500">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

