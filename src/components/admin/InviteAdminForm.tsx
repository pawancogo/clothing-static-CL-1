'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useMemo, useState } from 'react';
import { CustomSelect } from '@/components/custom-select';

type RoleOption = {
  slug: string;
  name: string;
  description: string | null;
};

type InviteAdminFormProps = {
  roleOptions: RoleOption[];
};

export function InviteAdminForm({ roleOptions }: InviteAdminFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const defaultRoleSlug = roleOptions[0]?.slug ?? '';
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    roleSlug: defaultRoleSlug,
  });

  const selectedRole = useMemo(
    () => roleOptions.find((role) => role.slug === formData.roleSlug),
    [formData.roleSlug, roleOptions]
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.roleSlug) return;

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/admin/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to send invitation');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/admin/admins');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100">
              <svg
                className="h-6 w-6 text-emerald-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-emerald-900">
                Invitation Sent!
              </h2>
              <p className="text-sm text-emerald-700">
                An invitation email has been sent to {formData.email} with{' '}
                {selectedRole?.name ?? 'admin'} access.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-800">{error}</div>
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-gray-700"
        >
          Email Address *
        </label>
        <input
          type="email"
          id="email"
          required
          value={formData.email}
          onChange={(e) =>
            setFormData({ ...formData, email: e.target.value })
          }
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          placeholder="admin@example.com"
        />
      </div>

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700"
        >
          Full Name *
        </label>
        <input
          type="text"
          id="name"
          required
          value={formData.name}
          onChange={(e) =>
            setFormData({ ...formData, name: e.target.value })
          }
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          placeholder="John Doe"
        />
      </div>

      <div>
        <label
          htmlFor="roleSlug"
          className="block text-sm font-medium text-gray-700"
        >
          Admin Role *
        </label>
        <CustomSelect
          options={roleOptions.map(role => ({ value: role.slug, label: role.name }))}
          value={formData.roleSlug}
          onChange={(value) => setFormData({ ...formData, roleSlug: value })}
          placeholder="Select role"
        />
        {selectedRole?.description && (
          <p className="mt-1 text-xs text-gray-500">
            {selectedRole.description}
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? 'Sending...' : 'Send Invitation'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/admins')}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

