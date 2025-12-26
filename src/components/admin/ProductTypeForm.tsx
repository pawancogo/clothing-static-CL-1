'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface ProductType {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isActive: boolean;
  metadata: any;
}

interface ProductTypeFormProps {
  productType?: ProductType;
}

export function ProductTypeForm({ productType }: ProductTypeFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEditMode = !!productType;

  const [formData, setFormData] = useState({
    key: productType?.key || '',
    name: productType?.name || '',
    description: productType?.description || '',
    isActive: productType?.isActive ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.key || !formData.name) {
      toast.error('Key and name are required');
      return;
    }

    // Validate key format (lowercase, alphanumeric, hyphens/underscores only)
    const keyRegex = /^[a-z0-9_-]+$/;
    if (!keyRegex.test(formData.key)) {
      toast.error('Key must be lowercase and contain only letters, numbers, hyphens, and underscores');
      return;
    }

    startTransition(async () => {
      try {
        const url = isEditMode
          ? `/api/admin/product-types/${productType.id}`
          : '/api/admin/product-types';
        const method = isEditMode ? 'PATCH' : 'POST';

        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            description: formData.description || null,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || `Failed to ${isEditMode ? 'update' : 'create'} product type`);
        }

        toast.success(`Product type ${isEditMode ? 'updated' : 'created'} successfully`);
        router.push('/admin/product-types');
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || `Failed to ${isEditMode ? 'update' : 'create'} product type`);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="space-y-6">
          <div>
            <Label htmlFor="key">Key *</Label>
            <Input
              id="key"
              value={formData.key}
              onChange={(e) => setFormData({ ...formData, key: e.target.value.toLowerCase().trim() })}
              disabled={isPending || isEditMode}
              placeholder="e.g., clothing, electronics, furniture"
              className="font-mono"
            />
            <p className="mt-1 text-xs text-gray-500">
              Unique identifier (lowercase, alphanumeric, hyphens/underscores only). Cannot be changed after creation.
            </p>
          </div>

          <div>
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={isPending}
              placeholder="e.g., Clothing, Electronics, Furniture"
            />
            <p className="mt-1 text-xs text-gray-500">
              Display name for the product type
            </p>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={isPending}
              placeholder="Optional description of this product type"
              rows={3}
            />
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isActive" className="font-normal cursor-pointer">
              Active
            </Label>
            <p className="ml-2 text-xs text-gray-500">
              Inactive product types won't appear in dropdowns
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving...' : isEditMode ? 'Update Product Type' : 'Create Product Type'}
        </Button>
      </div>
    </form>
  );
}

