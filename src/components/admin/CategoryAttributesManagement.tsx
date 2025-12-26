'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, Trash2, GripVertical, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface AttributeDefinition {
  id: string;
  key: string;
  name: string;
  type: string;
  scope: string;
  widgetType: string | null;
  isMultiValued: boolean;
  isVariant: boolean;
  isRequired: boolean;
  isFilterable: boolean;
  isSearchable: boolean;
  order: number;
  description: string | null;
  productType: {
    id: string;
    name: string;
  } | null;
  attributeValues: Array<{
    id: string;
    value: string;
    displayName: string | null;
  }>;
  _count?: {
    categoryAttributes: number;
  };
}

interface CategoryAttribute {
  id: string;
  categoryId: string;
  attributeDefinitionId: string;
  isRequired: boolean;
  order: number;
  attributeDefinition: AttributeDefinition;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  productTypeId: string | null;
}

interface ProductType {
  id: string;
  name: string;
  key: string;
}

interface CategoryAttributesManagementProps {
  category: Category;
  categoryAttributes: CategoryAttribute[];
  availableAttributes: AttributeDefinition[];
  productTypes: ProductType[];
}

export function CategoryAttributesManagement({
  category,
  categoryAttributes,
  availableAttributes,
  productTypes,
}: CategoryAttributesManagementProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAttributeId, setSelectedAttributeId] = useState<string>('');
  const [isRequired, setIsRequired] = useState(false);
  const [order, setOrder] = useState(0);

  // Get attributes not yet mapped to this category
  const mappedAttributeIds = new Set(
    categoryAttributes.map((ca) => ca.attributeDefinitionId)
  );
  const unmappedAttributes = availableAttributes.filter(
    (attr) => !mappedAttributeIds.has(attr.id)
  );

  const handleAddAttribute = async () => {
    if (!selectedAttributeId) {
      toast.error('Please select an attribute');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/admin/categories/${category.id}/attributes`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              attributeDefinitionId: selectedAttributeId,
              isRequired,
              order: categoryAttributes.length,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to add attribute');
          return;
        }

        toast.success('Attribute added to category');
        setIsDialogOpen(false);
        setSelectedAttributeId('');
        setIsRequired(false);
        router.refresh();
      } catch (error) {
        console.error('Error adding attribute:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleRemoveAttribute = async (attributeDefinitionId: string) => {
    if (!confirm('Are you sure you want to remove this attribute from the category?')) {
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/admin/categories/${category.id}/attributes?attributeDefinitionId=${attributeDefinitionId}`,
          {
            method: 'DELETE',
          }
        );

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to remove attribute');
          return;
        }

        toast.success('Attribute removed from category');
        router.refresh();
      } catch (error) {
        console.error('Error removing attribute:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleUpdateAttribute = async (
    attributeDefinitionId: string,
    updates: { isRequired?: boolean; order?: number }
  ) => {
    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/admin/categories/${category.id}/attributes/${attributeDefinitionId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to update attribute');
          return;
        }

        toast.success('Attribute updated');
        router.refresh();
      } catch (error) {
        console.error('Error updating attribute:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Category Attributes</h2>
          <p className="mt-1 text-sm text-gray-500">
            {categoryAttributes.length} attribute{categoryAttributes.length !== 1 ? 's' : ''} configured
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button disabled={unmappedAttributes.length === 0}>
              <Plus className="mr-2 h-4 w-4" />
              Add Attribute
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Attribute to Category</DialogTitle>
              <DialogDescription>
                Select an attribute to make it available for products in this category.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="attribute">Attribute</Label>
                <Select
                  value={selectedAttributeId}
                  onValueChange={setSelectedAttributeId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an attribute" />
                  </SelectTrigger>
                  <SelectContent>
                    {unmappedAttributes.map((attr) => (
                      <SelectItem key={attr.id} value={attr.id}>
                        {attr.name} ({attr.scope})
                        {attr.productType && ` - ${attr.productType.name}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isRequired"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <Label htmlFor="isRequired" className="cursor-pointer">
                  Required for this category
                </Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAddAttribute} disabled={!selectedAttributeId || isPending}>
                  Add Attribute
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {categoryAttributes.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
          <p className="text-gray-500">No attributes configured for this category.</p>
          <p className="mt-2 text-sm text-gray-400">
            Add attributes to enable suppliers to set product properties.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <span className="sr-only">Reorder</span>
                </TableHead>
                <TableHead>Attribute</TableHead>
                <TableHead>Scope</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Values</TableHead>
                <TableHead>Required</TableHead>
                <TableHead>Order</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categoryAttributes.map((ca, index) => (
                <TableRow key={ca.id}>
                  <TableCell>
                    <GripVertical className="h-4 w-4 text-gray-400" />
                  </TableCell>
                  <TableCell className="font-medium">
                    {ca.attributeDefinition.name}
                    <div className="text-xs text-gray-500">
                      {ca.attributeDefinition.key}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                      {ca.attributeDefinition.scope}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-gray-600">
                      {ca.attributeDefinition.type}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-gray-600">
                      {ca.attributeDefinition.attributeValues.length} value
                      {ca.attributeDefinition.attributeValues.length !== 1 ? 's' : ''}
                    </span>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() =>
                        handleUpdateAttribute(ca.attributeDefinitionId, {
                          isRequired: !ca.isRequired,
                        })
                      }
                      className="flex items-center gap-2"
                      disabled={isPending}
                    >
                      {ca.isRequired ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </TableCell>
                  <TableCell>
                    <input
                      type="number"
                      value={ca.order}
                      onChange={(e) =>
                        handleUpdateAttribute(ca.attributeDefinitionId, {
                          order: parseInt(e.target.value) || 0,
                        })
                      }
                      className="w-16 rounded-md border border-gray-300 px-2 py-1 text-sm"
                      disabled={isPending}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveAttribute(ca.attributeDefinitionId)}
                      disabled={isPending}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {unmappedAttributes.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <h3 className="text-sm font-semibold text-gray-900">
            Available Attributes ({unmappedAttributes.length})
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            These attributes are available but not yet mapped to this category.
          </p>
        </div>
      )}
    </div>
  );
}

