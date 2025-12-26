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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  productTypeId: string | null;
  order: number;
  isActive: boolean;
}

interface ProductType {
  id: string;
  name: string;
  key: string;
}

interface CategoryFormProps {
  category?: Category;
  categories: Category[];
  productTypes: ProductType[];
}

export function CategoryForm({ category, categories, productTypes }: CategoryFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEditMode = !!category;

  const [formData, setFormData] = useState({
    name: category?.name || '',
    slug: category?.slug || '',
    description: category?.description || '',
    image: category?.image || '',
    parentId: category?.parentId || '',
    productTypeId: category?.productTypeId || '',
    order: category?.order || 0,
    isActive: category?.isActive ?? true,
  });

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: isEditMode ? prev.slug : slugify(name),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.slug) {
      toast.error('Name and slug are required');
      return;
    }

    startTransition(async () => {
      try {
        const url = isEditMode
          ? `/api/admin/categories/${category.id}`
          : '/api/admin/categories';
        const method = isEditMode ? 'PATCH' : 'POST';

        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            parentId: formData.parentId || null,
            productTypeId: formData.productTypeId || null,
            description: formData.description || null,
            image: formData.image || null,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to save category');
        }

        toast.success(`Category ${isEditMode ? 'updated' : 'created'} successfully`);
        router.push('/admin/categories');
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'Failed to save category');
      }
    });
  };

  // Filter out current category from parent options (to prevent circular references)
  const availableParents = categories.filter((cat) => cat.id !== category?.id);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Men's Clothing, Women's Shoes"
              disabled={isPending}
              required
            />
          </div>

          <div>
            <Label htmlFor="slug">
              Slug <span className="text-red-500">*</span>
            </Label>
            <Input
              id="slug"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: slugify(e.target.value) })}
              placeholder="e.g., mens-clothing, womens-shoes"
              disabled={isPending}
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              URL-friendly identifier. Auto-generated from name if left empty.
            </p>
          </div>

          <div>
            <Label htmlFor="parentId">Parent Category</Label>
            <Select
              value={formData.parentId || '__none__'}
              onValueChange={(value) => setFormData({ ...formData, parentId: value === '__none__' ? '' : value })}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue placeholder="No parent (top-level category)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No parent (top-level category)</SelectItem>
                {availableParents.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-gray-500">
              Optional: Select a parent category to create a subcategory.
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
            <Label htmlFor="order">Display Order</Label>
            <Input
              id="order"
              type="number"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
              disabled={isPending}
            />
            <p className="mt-1 text-xs text-gray-500">
              Lower numbers appear first. Default: 0.
            </p>
          </div>

          <div>
            <Label htmlFor="image">Image URL</Label>
            <Input
              id="image"
              type="url"
              value={formData.image}
              onChange={(e) => setFormData({ ...formData, image: e.target.value })}
              placeholder="https://example.com/image.jpg"
              disabled={isPending}
            />
            <p className="mt-1 text-xs text-gray-500">
              Optional: URL to category image.
            </p>
          </div>
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Optional description for this category"
            disabled={isPending}
            rows={3}
          />
        </div>

        <div className="space-y-4 border-t pt-4">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              disabled={isPending}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isActive" className="font-normal cursor-pointer">
              Active (visible to users)
            </Label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t pt-4">
        <Link href="/admin/categories">
          <Button type="button" variant="outline" disabled={isPending}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Cancel
          </Button>
        </Link>
        <Button type="submit" disabled={isPending}>
          <Save className="mr-2 h-4 w-4" />
          {isPending ? 'Saving...' : isEditMode ? 'Update Category' : 'Create Category'}
        </Button>
      </div>
    </form>
  );
}

