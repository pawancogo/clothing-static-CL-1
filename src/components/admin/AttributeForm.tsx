'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
// Using native checkbox input

interface ProductType {
  id: string;
  name: string;
  key: string;
}

interface AttributeDefinition {
  id: string;
  key: string;
  name: string;
  type: string;
  scope: string;
  productTypeId: string | null;
  widgetType: string | null;
  isMultiValued: boolean;
  isVariant: boolean;
  isRequired: boolean;
  isFilterable: boolean;
  isSearchable: boolean;
  order: number;
  description: string | null;
}

interface AttributeFormProps {
  attribute?: AttributeDefinition;
  productTypes: ProductType[];
}

export function AttributeForm({ attribute, productTypes }: AttributeFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEditMode = !!attribute;

  const [formData, setFormData] = useState({
    key: attribute?.key || '',
    name: attribute?.name || '',
    type: attribute?.type || 'SELECT',
    scope: attribute?.scope || 'VARIANT',
    productTypeId: attribute?.productTypeId || '',
    widgetType: attribute?.widgetType || 'text',
    isMultiValued: attribute?.isMultiValued || false,
    isVariant: attribute?.isVariant || false,
    isRequired: attribute?.isRequired || false,
    isFilterable: attribute?.isFilterable ?? true,
    isSearchable: attribute?.isSearchable ?? true,
    order: attribute?.order || 0,
    description: attribute?.description || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.key || !formData.name) {
      toast.error('Key and name are required');
      return;
    }

    startTransition(async () => {
      try {
        const url = isEditMode
          ? `/api/admin/attributes/${attribute.id}`
          : '/api/admin/attributes';
        const method = isEditMode ? 'PATCH' : 'POST';

        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            productTypeId: formData.productTypeId || null,
            description: formData.description || null,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to save attribute');
        }

        toast.success(`Attribute ${isEditMode ? 'updated' : 'created'} successfully`);
        router.push('/admin/attributes');
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'Failed to save attribute');
      }
    });
  };

  const widgetTypeOptions = [
    { value: 'text', label: 'Text Input' },
    { value: 'select', label: 'Select Dropdown' },
    { value: 'multiselect', label: 'Multi-Select' },
    { value: 'number', label: 'Number Input' },
    { value: 'boolean', label: 'Checkbox' },
    { value: 'color_picker', label: 'Color Picker' },
    { value: 'image_upload', label: 'Image Upload' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="key">
              Key <span className="text-red-500">*</span>
            </Label>
            <Input
              id="key"
              value={formData.key}
              onChange={(e) => setFormData({ ...formData, key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
              placeholder="e.g., color, size, material"
              disabled={isPending || isEditMode}
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              Lowercase alphanumeric with underscores only. Cannot be changed after creation.
            </p>
          </div>

          <div>
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Color, Size, Material"
              disabled={isPending}
              required
            />
          </div>

          <div>
            <Label htmlFor="type">
              Type <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.type}
              onValueChange={(value) => setFormData({ ...formData, type: value })}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TEXT">Text</SelectItem>
                <SelectItem value="NUMBER">Number</SelectItem>
                <SelectItem value="BOOLEAN">Boolean</SelectItem>
                <SelectItem value="SELECT">Select (Predefined Values)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="scope">
              Scope <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.scope}
              onValueChange={(value) => setFormData({ ...formData, scope: value })}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PRODUCT">Product Level</SelectItem>
                <SelectItem value="VARIANT">Variant Level</SelectItem>
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-gray-500">
              Product-level attributes apply to the entire product. Variant-level attributes vary by variant.
            </p>
          </div>

          <div>
            <Label htmlFor="productTypeId">Product Type</Label>
            <Select
              value={formData.productTypeId || '__none__'}
              onValueChange={(value) => setFormData({ ...formData, productTypeId: value === '__none__' ? '' : value })}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Product Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">All Product Types</SelectItem>
                {productTypes.map((pt) => (
                  <SelectItem key={pt.id} value={pt.id}>
                    {pt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="widgetType">Widget Type</Label>
            <Select
              value={formData.widgetType}
              onValueChange={(value) => setFormData({ ...formData, widgetType: value })}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {widgetTypeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="order">Display Order</Label>
            <Input
              id="order"
              type="number"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
              disabled={isPending}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Optional description for this attribute"
            disabled={isPending}
            rows={3}
          />
        </div>

        <div className="space-y-4 border-t pt-4">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isMultiValued"
              checked={formData.isMultiValued}
              onChange={(e) =>
                setFormData({ ...formData, isMultiValued: e.target.checked })
              }
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isMultiValued" className="font-normal cursor-pointer">
              Allow multiple values
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isVariant"
              checked={formData.isVariant}
              onChange={(e) =>
                setFormData({ ...formData, isVariant: e.target.checked })
              }
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isVariant" className="font-normal cursor-pointer">
              Is variant attribute (e.g., size, color)
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isRequired"
              checked={formData.isRequired}
              onChange={(e) =>
                setFormData({ ...formData, isRequired: e.target.checked })
              }
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isRequired" className="font-normal cursor-pointer">
              Required
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isFilterable"
              checked={formData.isFilterable}
              onChange={(e) =>
                setFormData({ ...formData, isFilterable: e.target.checked })
              }
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isFilterable" className="font-normal cursor-pointer">
              Filterable (can be used in product filters)
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isSearchable"
              checked={formData.isSearchable}
              onChange={(e) =>
                setFormData({ ...formData, isSearchable: e.target.checked })
              }
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isSearchable" className="font-normal cursor-pointer">
              Searchable (can be searched)
            </Label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t pt-4">
        <Link href="/admin/attributes">
          <Button type="button" variant="outline" disabled={isPending}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Cancel
          </Button>
        </Link>
        <Button type="submit" disabled={isPending}>
          <Save className="mr-2 h-4 w-4" />
          {isPending ? 'Saving...' : isEditMode ? 'Update Attribute' : 'Create Attribute'}
        </Button>
      </div>
    </form>
  );
}

