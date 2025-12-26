'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CommonFilters } from '@/components/admin/CommonFilters';

interface AttributeValue {
  id: string;
  value: string;
  displayName: string | null;
  order: number;
  isActive: boolean;
}

interface AttributeDefinition {
  id: string;
  key: string;
  name: string;
  type: string;
  attributeValues: AttributeValue[];
}

interface AttributeValuesManagementProps {
  attribute: AttributeDefinition;
  searchParams?: {
    q?: string;
    status?: string;
  };
  totalCount?: number;
}

export function AttributeValuesManagement({ 
  attribute, 
  searchParams = {},
  totalCount = 0 
}: AttributeValuesManagementProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingValue, setEditingValue] = useState<AttributeValue | null>(null);
  const [formData, setFormData] = useState({
    value: '',
    displayName: '',
    order: 0,
    isActive: true,
  });

  const parseColorHex = (displayName: string | null): string | null => {
    if (!displayName) return null;
    const parts = displayName.split('|');
    return parts.length > 1 ? parts[1] : null;
  };

  const getColorDisplayName = (displayName: string | null): string => {
    if (!displayName) return '';
    const parts = displayName.split('|');
    return parts[0] || displayName;
  };

  const isColorAttribute = attribute.key === 'color';

  const handleOpenDialog = (value?: AttributeValue) => {
    if (value) {
      setEditingValue(value);
      const hex = isColorAttribute ? parseColorHex(value.displayName) : null;
      const displayName = getColorDisplayName(value.displayName);
      setFormData({
        value: value.value,
        displayName: displayName,
        order: value.order,
        isActive: value.isActive,
      });
      if (hex) {
        setFormData((prev) => ({ ...prev, hexCode: hex }));
      }
    } else {
      setEditingValue(null);
      setFormData({
        value: '',
        displayName: '',
        order: attribute.attributeValues.length,
        isActive: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingValue(null);
    setFormData({
      value: '',
      displayName: '',
      order: 0,
      isActive: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.value) {
      toast.error('Value is required');
      return;
    }

    startTransition(async () => {
      try {
        // For color attributes, combine displayName with hex code if provided
        let finalDisplayName = formData.displayName || formData.value;
        if (isColorAttribute && (formData as any).hexCode) {
          finalDisplayName = `${formData.displayName || formData.value}|${(formData as any).hexCode}`;
        }

        const url = editingValue
          ? `/api/admin/attributes/values/${editingValue.id}`
          : `/api/admin/attributes/${attribute.id}/values`;
        const method = editingValue ? 'PATCH' : 'POST';

        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            value: formData.value,
            displayName: finalDisplayName,
            order: formData.order,
            isActive: formData.isActive,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to save attribute value');
        }

        toast.success(`Value ${editingValue ? 'updated' : 'created'} successfully`);
        handleCloseDialog();
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'Failed to save attribute value');
      }
    });
  };

  const handleDelete = async (id: string, value: string) => {
    if (!confirm(`Are you sure you want to delete "${value}"?`)) {
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/attributes/values/${id}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to delete attribute value');
        }

        toast.success('Value deleted successfully');
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'Failed to delete attribute value');
      }
    });
  };

  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
  ];

  const filteredCount = attribute.attributeValues.length;
  const displayCount = totalCount > 0 ? totalCount : filteredCount;

  return (
    <div className="space-y-6">
      <CommonFilters
        total={displayCount}
        searchValue={searchParams.q || ''}
        statusValue={searchParams.status || ''}
        searchPlaceholder="Search values..."
        statusOptions={statusOptions}
        statusLabel="Status"
        showStatusFilter={true}
        resultsPerPage={filteredCount}
      />

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">
            Showing {filteredCount} of {displayCount} value{displayCount !== 1 ? 's' : ''}
            {searchParams.q && (
              <span className="ml-2 text-gray-500">
                (filtered by "{searchParams.q}")
              </span>
            )}
          </p>
        </div>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Add Value
            </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {editingValue ? 'Edit' : 'Add'} Value for {attribute.name}
              </DialogTitle>
              <DialogDescription>
                {isColorAttribute
                  ? 'Enter color name and optionally a hex code (e.g., #FF0000)'
                  : 'Enter the value and display name'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="value">
                  Value <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="value"
                  value={formData.value}
                  onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  placeholder="e.g., Red, Large, Cotton"
                  disabled={isPending || !!editingValue}
                  required
                />
                <p className="mt-1 text-xs text-gray-500">
                  This is the actual value stored in the database
                </p>
              </div>

              <div>
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  placeholder="e.g., Red, Large, Cotton"
                  disabled={isPending}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Optional. If not provided, the value will be used as display name
                </p>
              </div>

              {isColorAttribute && (
                <div>
                  <Label htmlFor="hexCode">Hex Code (Optional)</Label>
                  <Input
                    id="hexCode"
                    value={(formData as any).hexCode || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, hexCode: e.target.value } as any)
                    }
                    placeholder="#FF0000"
                    disabled={isPending}
                    pattern="^#[0-9A-Fa-f]{6}$"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Hex color code (e.g., #FF0000 for red). Will be stored with display name.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="order">Order</Label>
                  <Input
                    id="order"
                    type="number"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({ ...formData, order: parseInt(e.target.value) || 0 })
                    }
                    disabled={isPending}
                  />
                </div>

                <div className="flex items-center space-x-2 pt-6">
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
                    Active
                  </Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseDialog}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {isPending ? 'Saving...' : editingValue ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

      <div className="rounded-lg border border-gray-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Value</TableHead>
              <TableHead>Display Name</TableHead>
              {isColorAttribute && <TableHead>Color</TableHead>}
              <TableHead>Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {attribute.attributeValues.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isColorAttribute ? 6 : 5} className="text-center py-8 text-gray-500">
                  No values defined. Add values to allow suppliers to select from predefined options.
                </TableCell>
              </TableRow>
            ) : (
              attribute.attributeValues.map((value) => {
                const hex = isColorAttribute ? parseColorHex(value.displayName) : null;
                const displayName = getColorDisplayName(value.displayName);

                return (
                  <TableRow key={value.id}>
                    <TableCell className="font-mono text-sm">{value.value}</TableCell>
                    <TableCell>{displayName || value.value}</TableCell>
                    {isColorAttribute && (
                      <TableCell>
                        {hex ? (
                          <div className="flex items-center gap-2">
                            <div
                              className="h-6 w-6 rounded border border-gray-300"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                            <span className="text-xs text-gray-500">{hex}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">No hex code</span>
                        )}
                      </TableCell>
                    )}
                    <TableCell>{value.order}</TableCell>
                    <TableCell>
                      <Badge variant={value.isActive ? 'default' : 'secondary'}>
                        {value.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDialog(value)}
                          disabled={isPending}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(value.id, value.value)}
                          disabled={isPending}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

