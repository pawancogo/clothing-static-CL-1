'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface InventoryStockFormProps {
  variantId: string;
  productName: string;
  variantName?: string | null;
  sku: string;
  stockQuantity: number;
  reservedQuantity: number;
  isActive: boolean;
}

export function InventoryStockForm({
  variantId,
  productName,
  variantName,
  sku,
  stockQuantity,
  reservedQuantity,
  isActive,
}: InventoryStockFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState({
    stockQuantity: stockQuantity.toString(),
    reservedQuantity: reservedQuantity.toString(),
    isActive,
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const stock = Number(formData.stockQuantity);
    const reserved = Number(formData.reservedQuantity);

    if (!Number.isFinite(stock) || stock < 0) {
      toast.error('Stock quantity must be a positive number');
      return;
    }

    if (!Number.isFinite(reserved) || reserved < 0) {
      toast.error('Reserved quantity must be a positive number');
      return;
    }

    if (reserved > stock) {
      toast.error('Reserved quantity cannot exceed stock quantity');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/inventory/${variantId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            stockQuantity: stock,
            reservedQuantity: reserved,
            isActive: formData.isActive,
            notes: formData.notes || undefined,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to update inventory');
          return;
        }

        toast.success('Inventory updated');
        router.push('/supplier/inventory');
        router.refresh();
      } catch (error) {
        console.error('Inventory update error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Variant Details</h2>
          <div>
            <p className="text-sm text-gray-500">Product</p>
            <p className="text-sm font-semibold text-gray-900">{productName}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Variant</p>
              <p className="text-sm font-semibold text-gray-900">
                {variantName || 'Unnamed variant'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">SKU</p>
              <p className="text-sm font-mono text-gray-900">{sku}</p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Inventory</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="stockQuantity">Stock quantity *</Label>
              <Input
                id="stockQuantity"
                type="number"
                min="0"
                value={formData.stockQuantity}
                onChange={(e) => setFormData((prev) => ({ ...prev, stockQuantity: e.target.value }))}
                disabled={isPending}
              />
            </div>
            <div>
              <Label htmlFor="reservedQuantity">Reserved quantity</Label>
              <Input
                id="reservedQuantity"
                type="number"
                min="0"
                value={formData.reservedQuantity}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, reservedQuantity: e.target.value }))
                }
                disabled={isPending}
              />
              <p className="mt-1 text-xs text-gray-500">
                Units reserved in carts or pending orders.
              </p>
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
              Variant is active and available for purchase
            </Label>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Notes</h2>
          <div>
            <Label htmlFor="notes">Adjustment notes</Label>
            <Input
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Optional note about this adjustment"
              disabled={isPending}
            />
          </div>
        </section>

        <div className="flex items-center justify-between border-t border-gray-200 pt-6">
          <Link href="/supplier/inventory">
            <Button type="button" variant="outline" disabled={isPending}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            <Save className="mr-2 h-4 w-4" />
            {isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}

