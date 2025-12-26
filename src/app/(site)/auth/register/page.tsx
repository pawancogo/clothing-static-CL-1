'use client';

// Register Page
// User registration with email verification

import React, { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { resendVerification } from '@/lib/auth/client';
import { Input } from '@/components/ui';
const initialCustomerForm = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const initialSupplierForm = {
  organizationName: '',
  organizationSlug: '',
  description: '',
  website: '',
  organizationEmail: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  country: 'India',
  pincode: '',
  taxId: '',
  gstNumber: '',
  ownerName: '',
  ownerEmail: '',
  ownerPhone: '',
  ownerPassword: '',
  ownerConfirmPassword: '',
};

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<'customer' | 'supplier'>('customer');
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [supplierForm, setSupplierForm] = useState(initialSupplierForm);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [successType, setSuccessType] = useState<'customer' | 'supplier' | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRegisteredEmail, setLastRegisteredEmail] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccessMessage(null);

    if (accountType === 'customer') {
      if (customerForm.password !== customerForm.confirmPassword) {
        setError('Passwords do not match');
        return;
      }

      if (customerForm.password.length < 8) {
        setError('Password must be at least 8 characters');
        return;
      }
    } else {
      if (supplierForm.ownerPassword !== supplierForm.ownerConfirmPassword) {
        setError('Owner passwords do not match');
        return;
      }

      if (supplierForm.ownerPassword.length < 8) {
        setError('Owner password must be at least 8 characters');
        return;
      }

      if (!supplierForm.organizationSlug) {
        setError('Organization slug is required');
        return;
      }
    }

    setLoading(true);

    try {
      if (accountType === 'customer') {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: customerForm.name,
            email: customerForm.email,
            password: customerForm.password,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(formatApiError(data, 'Registration failed'));
          return;
        }

        setSuccessType('customer');
        setLastRegisteredEmail(customerForm.email);
        setSuccessMessage('Registration successful! Please verify your email to continue.');
        
        // If user is logged in (token was set), redirect to verification page with full reload
        // Use window.location.href to force full page reload so cookie is picked up
        if (data.user) {
          setTimeout(() => {
            window.location.href = `/auth/verify?email=${encodeURIComponent(data.email || customerForm.email)}&type=customer`;
          }, 1000);
        } else if (data.requiresVerification) {
          // Fallback: redirect to verification page if not logged in
          setTimeout(() => {
            router.push(`/auth/verify?email=${encodeURIComponent(data.email || customerForm.email)}&type=customer`);
          }, 1000);
        }
      } else {
        const response = await fetch('/api/supplier/onboard', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            organizationName: supplierForm.organizationName,
            organizationSlug: supplierForm.organizationSlug,
            description: supplierForm.description,
            website: supplierForm.website || undefined,
            email: supplierForm.organizationEmail,
            phone: supplierForm.phone,
            address: supplierForm.address,
            city: supplierForm.city,
            state: supplierForm.state,
            country: supplierForm.country,
            pincode: supplierForm.pincode,
            taxId: supplierForm.taxId,
            gstNumber: supplierForm.gstNumber,
            ownerName: supplierForm.ownerName,
            ownerEmail: supplierForm.ownerEmail,
            ownerPassword: supplierForm.ownerPassword,
            ownerPhone: supplierForm.ownerPhone,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(formatApiError(data, 'Supplier onboarding failed'));
          return;
        }

        setSuccessType('supplier');
        setSuccessMessage(
          'Thanks! Your supplier application has been submitted and is pending admin approval.'
        );
        setLastRegisteredEmail(supplierForm.ownerEmail);
        
        // If user is logged in (token was set), redirect to supplier dashboard
        // Use window.location.href to force full page reload so cookie is picked up
        // The dashboard will handle email verification redirect if needed
        if (data.user) {
          // Small delay to ensure cookie is set, then force full page reload
          setTimeout(() => {
            window.location.href = '/supplier';
          }, 100);
        } else if (data.requiresVerification) {
          // Fallback: redirect to verification page if not logged in
          router.push(`/auth/verify?email=${encodeURIComponent(data.email || supplierForm.ownerEmail)}&type=supplier`);
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (successMessage) {
    return (
      <RegistrationSuccess
        type={successType}
        message={successMessage}
        email={successType === 'customer' ? lastRegisteredEmail : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen auth-hero flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-foreground">
            {accountType === 'customer'
              ? 'Create your customer account'
              : 'Apply to become a supplier'}
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Or{' '}
            <Link
              href="/auth/login"
              className="font-medium text-primary hover:text-primary/80"
            >
              sign in to your existing account
            </Link>
          </p>
        </div>
        <div className="mt-8 space-y-3">
          <p className="text-sm font-medium text-foreground/80">Sign up as</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ACCOUNT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setAccountType(option.value);
                  setError('');
                }}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  accountType === option.value
                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                    : 'border-border text-muted-foreground hover:border-foreground/30'
                }`}
              >
                <p>{option.label}</p>
                <p className="text-xs font-normal text-muted-foreground/80">{option.helper}</p>
              </button>
            ))}
          </div>
        </div>
        <form className="space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          )}
          {accountType === 'customer' ? (
            <CustomerFields form={customerForm} onChange={setCustomerForm} />
          ) : (
            <SupplierFields form={supplierForm} onChange={setSupplierForm} />
          )}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-semibold rounded-md text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading
                ? accountType === 'customer'
                  ? 'Creating account...'
                  : 'Submitting application...'
                : accountType === 'customer'
                  ? 'Create account'
                  : 'Submit application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CustomerFields({
  form,
  onChange,
}: {
  form: typeof initialCustomerForm;
  onChange: (value: typeof form) => void;
}) {
  return (
    <div className="rounded-md shadow-sm space-y-4">
      <InputField
        label="Full Name"
        value={form.name}
        onChange={(value) => onChange({ ...form, name: value })}
        required
        placeholder="Full Name"
      />
      <InputField
        label="Email address"
        type="email"
        value={form.email}
        onChange={(value) => onChange({ ...form, email: value })}
        required
        placeholder="Email address"
      />
      <InputField
        label="Password"
        type="password"
        value={form.password}
        onChange={(value) => onChange({ ...form, password: value })}
        required
        placeholder="Password (min 8 characters)"
      />
      <InputField
        label="Confirm Password"
        type="password"
        value={form.confirmPassword}
        onChange={(value) => onChange({ ...form, confirmPassword: value })}
        required
        placeholder="Confirm password"
      />
    </div>
  );
}

function SupplierFields({
  form,
  onChange,
}: {
  form: typeof initialSupplierForm;
  onChange: (value: typeof initialSupplierForm) => void;
}) {
  return (
    <div className="space-y-6 rounded-2xl border border-border/70 bg-white/90 backdrop-blur p-4 shadow-lg">
      <p className="text-xs text-muted-foreground">
        This form creates the primary owner account. You can invite additional team members
        after approval, either via the supplier dashboard or through admin invitations.
      </p>
      <div className="space-y-4">
        <p className="text-sm font-semibold text-foreground">Organization details</p>
        <div className="grid gap-4">
          <InputField
            label="Organization name"
            value={form.organizationName}
            onChange={(value) => onChange({ ...form, organizationName: value })}
            required
            placeholder="Organization name"
          />
          <InputField
            label="Organization slug"
            value={form.organizationSlug}
            onChange={(value) =>
              onChange({
                ...form,
                organizationSlug: slugify(value),
              })
            }
            required
            placeholder="e.g., acme-suppliers"
          />
          <InputField
            label="Official contact email"
            type="email"
            value={form.organizationEmail}
            onChange={(value) =>
              onChange({ ...form, organizationEmail: value })
            }
            required
            placeholder="contact@company.com"
          />
          <input
            type="text"
            placeholder="Website (optional)"
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.website}
            onChange={(e) => onChange({ ...form, website: e.target.value })}
          />
          <textarea
            placeholder="Describe your catalog or specialty (optional)"
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.description}
            onChange={(e) => onChange({ ...form, description: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-4">
        <p className="text-sm font-semibold text-foreground">Business details</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Phone"
            value={form.phone}
            onChange={(value) => onChange({ ...form, phone: value })}
            placeholder="Business phone"
          />
          <input
            type="text"
            placeholder="Tax ID (optional)"
            className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.taxId}
            onChange={(e) => onChange({ ...form, taxId: e.target.value })}
          />
          <input
            type="text"
            placeholder="GST Number (optional)"
            className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.gstNumber}
            onChange={(e) => onChange({ ...form, gstNumber: e.target.value })}
          />
          <input
            type="text"
            placeholder="Pincode"
            className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.pincode}
            onChange={(e) => onChange({ ...form, pincode: e.target.value })}
          />
        </div>
        <div className="grid gap-4">
          <input
            type="text"
            placeholder="Address (optional)"
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.address}
            onChange={(e) => onChange({ ...form, address: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              placeholder="City"
              className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
              value={form.city}
              onChange={(e) => onChange({ ...form, city: e.target.value })}
            />
            <input
              type="text"
              placeholder="State"
              className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
              value={form.state}
              onChange={(e) => onChange({ ...form, state: e.target.value })}
            />
          </div>
          <input
            type="text"
            placeholder="Country"
            className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.country}
            onChange={(e) => onChange({ ...form, country: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-4">
        <p className="text-sm font-semibold text-foreground">Owner account</p>
        <div className="grid gap-4">
          <InputField
            label="Owner full name"
            value={form.ownerName}
            onChange={(value) => onChange({ ...form, ownerName: value })}
            required
            placeholder="Owner full name"
          />
          <InputField
            label="Owner email"
            type="email"
            value={form.ownerEmail}
            onChange={(value) => onChange({ ...form, ownerEmail: value })}
            required
            placeholder="owner@company.com"
          />
          <input
            type="text"
            placeholder="Owner phone (optional)"
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
            value={form.ownerPhone}
            onChange={(e) => onChange({ ...form, ownerPhone: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="password"
              required
              placeholder="Owner password"
            className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
              value={form.ownerPassword}
              onChange={(e) => onChange({ ...form, ownerPassword: e.target.value })}
            />
            <input
              type="password"
              required
              placeholder="Confirm password"
              className="rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none bg-white/80"
              value={form.ownerConfirmPassword}
              onChange={(e) => onChange({ ...form, ownerConfirmPassword: e.target.value })}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Once approved, the owner can invite other team members from the supplier dashboard.
        </p>
      </div>
    </div>
  );
}

type InputFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  error?: string | string[];
};

function InputField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
  error,
}: InputFieldProps) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium text-foreground/90">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      <Input
        type={type as any}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className={error ? 'border-red-300' : ''}
        aria-invalid={error ? true : undefined}
      />
      {error && (
        <p className="text-xs text-red-600">
          {Array.isArray(error) ? error.join(', ') : error}
        </p>
      )}
    </div>
  );
}

const ACCOUNT_OPTIONS: Array<{
  value: 'customer' | 'supplier';
  label: string;
  helper: string;
}> = [
  {
    value: 'customer',
    label: 'Customer',
    helper: 'Shop on the marketplace',
  },
  {
    value: 'supplier',
    label: 'Supplier',
    helper: 'Sell products on the platform',
  },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatApiError(data: any, fallback: string) {
  if (!data) {
    return fallback;
  }

  if (Array.isArray(data.details) && data.details.length > 0) {
    const firstDetail = data.details[0];
    if (typeof firstDetail?.message === 'string' && firstDetail.message.length > 0) {
      return firstDetail.message;
    }
  }

  if (typeof data.error === 'string' && data.error.length > 0) {
    return data.error;
  }

  return fallback;
}

function RegistrationSuccess({
  type,
  message,
  email,
}: {
  type: 'customer' | 'supplier' | null;
  message: string;
  email?: string;
}) {
  const router = useRouter();
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!email) {
      setResendStatus('error');
      setResendMessage('Email address missing from registration data.');
      return;
    }

    setResending(true);
    setResendStatus('idle');
    setResendMessage('');

    const result = await resendVerification(email);

    if (result.success) {
      setResendStatus('success');
      setResendMessage('Verification email sent. Please check your inbox.');
    } else {
      setResendStatus('error');
      setResendMessage(result.error || 'Failed to resend verification email.');
    }

    setResending(false);
  };

  return (
    <div className="min-h-screen auth-hero flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <div className="rounded-md border border-primary/30 bg-primary/10 p-5 text-primary">
          <h3 className="text-base font-medium">{message}</h3>
          {type === 'supplier' && (
            <p className="mt-2 text-sm text-primary">
              We&apos;ll notify you via email once your organization is approved.
            </p>
          )}
          {type === 'customer' && email && (
            <div className="mt-4 space-y-3 text-sm">
              <p>
                We sent a verification email to <strong>{email}</strong>. Please verify your account to continue.
              </p>
              <div className="space-y-2">
                <button
                onClick={() =>
                  router.push(
                    `/auth/verify?email=${encodeURIComponent(email)}&type=${type ?? 'customer'}`
                  )
                }
                  className="w-full rounded-md border border-primary/30 bg-white px-3 py-2 font-medium text-primary hover:bg-primary/10 transition"
                >
                  Open verification page
                </button>
                <button
                  onClick={handleResend}
                  disabled={resending}
                  className="w-full rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground hover:bg-primary/90 transition disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {resending ? 'Sending...' : 'Resend verification email'}
                </button>
                {resendStatus !== 'idle' && (
                  <p
                    className={`text-xs ${
                      resendStatus === 'success' ? 'text-primary' : 'text-destructive'
                    }`}
                  >
                    {resendMessage}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
        <button
          onClick={() => router.push(accountTypeRedirect(type))}
          className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-secondary transition"
        >
          Return to {type === 'supplier' ? 'home' : 'login'} page
        </button>
      </div>
    </div>
  );
}

function accountTypeRedirect(type: 'customer' | 'supplier' | null) {
  if (type === 'customer') return '/auth/login';
  if (type === 'supplier') return '/';
  return '/';
}
