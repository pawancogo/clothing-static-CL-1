'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/custom-select';

interface ReturnCreationFormProps {
  orders: Array<{
    id: string;
    orderNumber: string;
    createdAt: Date;
    items: Array<{
      id: string;
      quantity: number;
      product: {
        name: string;
        images: Array<{ url: string }>;
      };
      variant: {
        name: string;
      };
    }>;
  }>;
}

export function ReturnCreationForm({ orders }: ReturnCreationFormProps) {
  const router = useRouter();
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?.id || '');
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('Damaged product');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentOrder = orders.find((order) => order.id === selectedOrderId);

  const handleItemToggle = (orderItemId: string, checked: boolean) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (checked) {
        next[orderItemId] = 1;
      } else {
        delete next[orderItemId];
      }
      return next;
    });
  };

  const handleQuantityChange = (orderItemId: string, quantity: number) => {
    setSelectedItems((prev) => ({
      ...prev,
      [orderItemId]: quantity,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedOrderId || Object.keys(selectedItems).length === 0) {
      toast.error('Select at least one item to return');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/customer/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          orderId: selectedOrderId,
          items: Object.entries(selectedItems).map(([orderItemId, qty]) => ({
            orderItemId,
            quantity: qty,
          })),
          reason,
          description,
        }),
      });

      if (response.ok) {
        toast.success('Return request submitted');
        router.push('/customer/returns');
        router.refresh();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to submit return');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <label className="text-sm font-medium text-gray-700">Select Order</label>
        <CustomSelect
          options={orders.map(order => ({
            value: order.id,
            label: `${order.orderNumber} — ${new Date(order.createdAt).toLocaleDateString()}`,
          }))}
          value={selectedOrderId}
          onChange={(value) => {
            setSelectedOrderId(value);
            setSelectedItems({});
          }}
          placeholder="Select an order"
          searchable={orders.length > 10}
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Select Items</h2>
        {currentOrder?.items.map((item) => {
          const isSelected = selectedItems[item.id] !== undefined;
          const maxQty = item.quantity;
          return (
            <div
              key={item.id}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border rounded-lg p-4"
            >
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={(e) => handleItemToggle(item.id, e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <p className="font-medium text-gray-900">{item.product.name}</p>
                  <p className="text-sm text-gray-600">{item.variant?.name || 'N/A'}</p>
                  <p className="text-xs text-gray-500">
                    Ordered qty: {item.quantity}
                  </p>
                </div>
              </label>
              {isSelected && (
                <div className="flex items-center gap-2">
                  <label htmlFor={`qty-${item.id}`} className="text-sm text-gray-600">
                    Quantity
                  </label>
                  <input
                    id={`qty-${item.id}`}
                    type="number"
                    min={1}
                    max={maxQty}
                    value={selectedItems[item.id]}
                    onChange={(e) =>
                      handleQuantityChange(item.id, Math.min(maxQty, Math.max(1, Number(e.target.value))))}
                    className="w-20 rounded border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              )}
            </div>
          );
        })}
        {currentOrder && currentOrder.items.length === 0 && (
          <p className="text-sm text-gray-500">No items found for this order.</p>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700">Return Reason</label>
          <CustomSelect
            options={[
              { value: 'Damaged product', label: 'Damaged product' },
              { value: 'Incorrect item delivered', label: 'Incorrect item delivered' },
              { value: 'Poor quality', label: 'Poor quality' },
              { value: 'Ordered by mistake', label: 'Ordered by mistake' },
              { value: 'Other', label: 'Other' },
            ]}
            value={reason}
            onChange={setReason}
            placeholder="Select return reason"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Additional Details</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Provide any additional details that can help us process the return"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || Object.keys(selectedItems).length === 0}
          className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Return'}
        </button>
      </div>
    </form>
  );
}

