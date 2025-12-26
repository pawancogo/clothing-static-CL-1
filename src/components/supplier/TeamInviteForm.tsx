'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface RoleOption {
  id: string;
  name: string;
  slug: string;
}

interface TeamInviteFormProps {
  roles: RoleOption[];
}

export function TeamInviteForm({ roles }: TeamInviteFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    roleId: roles[0]?.id ?? '',
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.email.trim()) {
      toast.error('Email is required');
      return;
    }

    if (!formData.roleId) {
      toast.error('Role is required');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch('/api/supplier/team/invite', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name.trim() || undefined,
            email: formData.email.trim(),
            roleId: formData.roleId,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to invite team member');
          return;
        }

        toast.success('Invitation sent');
        router.push('/supplier/team');
        router.refresh();
      } catch (error) {
        console.error('Team invite error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Optional"
              disabled={isPending}
            />
          </div>
          <div>
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="member@example.com"
              disabled={isPending}
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="role">Role *</Label>
          <Select
            value={formData.roleId}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, roleId: value }))}
            disabled={isPending}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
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

        <div className="flex items-center justify-between border-t border-gray-200 pt-6">
          <Link href="/supplier/team">
            <Button type="button" variant="outline" disabled={isPending}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            <Send className="mr-2 h-4 w-4" />
            {isPending ? 'Sending...' : 'Send Invite'}
          </Button>
        </div>
      </form>
    </div>
  );
}

