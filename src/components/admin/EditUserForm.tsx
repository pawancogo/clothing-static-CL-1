'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CustomSelect } from '@/components/custom-select';

interface User {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  emailVerified: Date | null;
  deletedAt: Date | null;
}

export function EditUserForm({ user }: { user: User }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    name: user.name || '',
    phone: user.phone || '',
    emailVerified: user.emailVerified ? 'true' : 'false',
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/users/${user.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name.trim() || null,
            phone: formData.phone.trim() || null,
            emailVerified: formData.emailVerified === 'true',
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to update user');
          return;
        }

        toast.success('User updated successfully');
        // Redirect after a short delay
        setTimeout(() => {
          router.push(`/admin/users/${user.id}`);
          router.refresh();
        }, 1000);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'An error occurred');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">User Information</h2>
        <p className="mt-1 text-sm text-gray-500">
          Update user details and account status.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            type="email"
            id="email"
            value={user.email}
            disabled
            className="bg-muted"
          />
          <p className="text-xs text-muted-foreground">
            Email cannot be changed
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="User name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            type="tel"
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="Phone number"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="emailVerified">Email Verification Status</Label>
          <CustomSelect
            options={[
              { value: 'false', label: 'Not Verified' },
              { value: 'true', label: 'Verified' },
            ]}
            value={formData.emailVerified}
            onChange={(value) => setFormData({ ...formData, emailVerified: value })}
            placeholder="Select status"
          />
          <p className="text-xs text-muted-foreground">
            {formData.emailVerified === 'true'
              ? 'User email will be marked as verified'
              : 'User email will be marked as not verified'}
          </p>
        </div>

        {user.deletedAt && (
          <div className="rounded-md bg-rose-50 p-4">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-rose-800">
                  User is Blocked
                </h3>
                <div className="mt-2 text-sm text-rose-700">
                  <p>
                    This user account is currently blocked. Unblock the user from the user details page to restore access.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>


      <div className="flex items-center justify-end gap-3 border-t pt-6">
        <Button
          type="button"
          variant="outline"
          asChild
        >
          <Link href={`/admin/users/${user.id}`}>Cancel</Link>
        </Button>
        <Button
          type="submit"
          disabled={isPending}
        >
          {isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}

