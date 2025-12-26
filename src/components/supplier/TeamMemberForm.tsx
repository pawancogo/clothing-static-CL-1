'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Save, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TeamMemberFormProps {
  membership: {
    id: string;
    roleId: string;
    status: string;
  };
  roles: Array<{
    id: string;
    name: string;
  }>;
}

const statusOptions = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

export function TeamMemberForm({ membership, roles }: TeamMemberFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    roleId: membership.roleId,
    status: membership.status,
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/team/members/${membership.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            roleId: formData.roleId,
            status: formData.status,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to update member');
          return;
        }

        toast.success('Team member updated');
        router.push('/supplier/team');
        router.refresh();
      } catch (error) {
        console.error('Update team member error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleRemove = () => {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/team/members/${membership.id}`, {
          method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to remove member');
          return;
        }

        toast.success('Team member removed');
        router.push('/supplier/team');
        router.refresh();
      } catch (error) {
        console.error('Remove team member error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <Label>Role</Label>
          <Select
            value={formData.roleId}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, roleId: value }))}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a role" />
            </SelectTrigger>
            <SelectContent>
              {roles.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Status</Label>
          <Select
            value={formData.status}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-6">
          <Link href="/supplier/team">
            <Button type="button" variant="outline" disabled={isPending}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              className="text-red-600 hover:text-red-700"
              onClick={handleRemove}
              disabled={isPending}
            >
              <Ban className="mr-2 h-4 w-4" />
              Remove
            </Button>
            <Button type="submit" disabled={isPending}>
              <Save className="mr-2 h-4 w-4" />
              {isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

