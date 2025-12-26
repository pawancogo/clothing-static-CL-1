'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface DeliveryChargeFormProps {
  organizationId: string;
  mode?: 'create' | 'edit';
  charge?: {
    id: string;
    minOrderValue: number;
    maxOrderValue: number | null;
    charge: number;
    isActive: boolean;
  };
}

export function DeliveryChargeForm({
  organizationId,
  mode = 'create',
  charge,
}: DeliveryChargeFormProps) {
  const router = useRouter();
  const isEditMode = mode === 'edit' && !!charge;
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    minOrderValue: charge ? Number(charge.minOrderValue).toString() : '0',
    maxOrderValue: charge?.maxOrderValue ? Number(charge.maxOrderValue).toString() : '',
    deliveryCharge: charge ? Number(charge.charge).toString() : '',
    isActive: charge?.isActive ?? true,
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const min = Number(formData.minOrderValue);
    const max = formData.maxOrderValue ? Number(formData.maxOrderValue) : undefined;
    const fee = Number(formData.deliveryCharge);

    if (!Number.isFinite(min) || min < 0) {
      toast.error('Minimum order value must be 0 or higher');
      return;
    }

    if (max !== undefined && (!Number.isFinite(max) || max <= min)) {
      toast.error('Maximum order value must be greater than minimum');
      return;
    }

    if (!Number.isFinite(fee) || fee < 0) {
      toast.error('Delivery charge must be 0 or higher');
      return;
    }

    startTransition(async () => {
      try {
        const endpoint = isEditMode
          ? `/api/supplier/shipping/charges/${charge?.id}`
          : '/api/supplier/shipping/charges';
        const method = isEditMode ? 'PATCH' : 'POST';

        const response = await fetch(endpoint, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            minOrderValue: min,
            maxOrderValue: max,
            charge: fee,
            isActive: formData.isActive,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to save delivery charge');
          return;
        }

        toast.success(isEditMode ? 'Delivery charge updated' : 'Delivery charge created');
        router.push('/supplier/shipping');
        router.refresh();
      } catch (error) {
        console.error('Delivery charge save error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleDelete = () => {
    if (!charge) return;

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/shipping/charges/${charge.id}`, {
          method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to delete delivery charge');
          return;
        }
        toast.success('Delivery charge deleted');
        router.push('/supplier/shipping');
        router.refresh();
      } catch (error) {
        console.error('Delete delivery charge error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="minOrderValue">Minimum order value *</Label>
            <Input
              id="minOrderValue"
              type="number"
              step="0.01"
              min="0"
              value={formData.minOrderValue}
              onChange={(e) => setFormData((prev) => ({ ...prev, minOrderValue: e.target.value }))}
              disabled={isPending}
            />
          </div>
          <div>
            <Label htmlFor="maxOrderValue">Maximum order value</Label>
            <Input
              id="maxOrderValue"
              type="number"
              step="0.01"
              min="0"
              value={formData.maxOrderValue}
              onChange={(e) => setFormData((prev) => ({ ...prev, maxOrderValue: e.target.value }))}
              disabled={isPending}
              placeholder="No limit"
            />
          </div>
          <div>
            <Label htmlFor="deliveryCharge">Delivery charge (₹) *</Label>
            <Input
              id="deliveryCharge"
              type="number"
              step="0.01"
              min="0"
              value={formData.deliveryCharge}
              onChange={(e) => setFormData((prev) => ({ ...prev, deliveryCharge: e.target.value }))}
              disabled={isPending}
            />
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <input
            id="isActive"
            type="checkbox"
            checked={formData.isActive}
            onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
            disabled={isPending}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <Label htmlFor="isActive" className="text-sm text-gray-700">
            Delivery charge is active
          </Label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-6">
          <Link href="/supplier/shipping">
            <Button type="button" variant="outline" disabled={isPending}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            {isEditMode && (
              <Button
                type="button"
                variant="ghost"
                className="text-red-600 hover:text-red-700"
                onClick={handleDelete}
                disabled={isPending}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            )}
            <Button type="submit" disabled={isPending}>
              <Save className="mr-2 h-4 w-4" />
              {isPending ? (isEditMode ? 'Saving...' : 'Creating...') : isEditMode ? 'Save Changes' : 'Create Charge'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

