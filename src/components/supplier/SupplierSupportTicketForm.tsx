'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/custom-select';
import { HelpCircle, Send, Loader2 } from 'lucide-react';

interface Order {
  id: string;
  orderNumber: string;
  createdAt: Date;
  status: string;
}

interface SupplierSupportTicketFormProps {
  orders: Order[];
}

export function SupplierSupportTicketForm({ orders }: SupplierSupportTicketFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    category: 'GENERAL',
    priority: 'MEDIUM',
    orderId: '',
    body: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.subject.trim() || !formData.body.trim()) {
      toast.error('Subject and message are required');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/supplier/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          subject: formData.subject,
          category: formData.category,
          priority: formData.priority,
          orderId: formData.orderId || undefined,
          body: formData.body,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Support ticket created successfully');
        router.push(`/supplier/support/${data.data.id}`);
        router.refresh();
      } else {
        toast.error(data.error || 'Failed to create support ticket');
      }
    } catch (error) {
      toast.error('An error occurred while creating the ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Ticket Information</h2>
        <div className="space-y-6">
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
              Subject *
            </label>
            <input
              type="text"
              id="subject"
              required
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Brief description of your issue"
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <CustomSelect
                options={[
                  { value: 'GENERAL', label: 'General' },
                  { value: 'ORDER', label: 'Order Related' },
                  { value: 'PAYMENT', label: 'Payment Issue' },
                  { value: 'PRODUCT', label: 'Product Issue' },
                  { value: 'TECHNICAL', label: 'Technical Support' },
                  { value: 'ACCOUNT', label: 'Account Issue' },
                ]}
                value={formData.category}
                onChange={(value) => setFormData({ ...formData, category: value })}
                placeholder="Select category"
              />
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <CustomSelect
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'URGENT', label: 'Urgent' },
                ]}
                value={formData.priority}
                onChange={(value) => setFormData({ ...formData, priority: value })}
                placeholder="Select priority"
              />
            </div>
          </div>

          {orders.length > 0 && (
            <div>
              <label htmlFor="orderId" className="block text-sm font-medium text-gray-700 mb-2">
                Related Order (Optional)
              </label>
              <CustomSelect
                options={[
                  { value: '', label: 'Select an order (optional)' },
                  ...orders.map(order => ({
                    value: order.id,
                    label: `${order.orderNumber} - ${new Date(order.createdAt).toLocaleDateString()} (${order.status})`,
                  })),
                ]}
                value={formData.orderId}
                onChange={(value) => setFormData({ ...formData, orderId: value })}
                placeholder="Select an order"
                searchable={orders.length > 10}
              />
            </div>
          )}

          <div>
            <label htmlFor="body" className="block text-sm font-medium text-gray-700 mb-2">
              Message *
            </label>
            <textarea
              id="body"
              required
              rows={8}
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              placeholder="Describe your issue in detail..."
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4">
        <button
          type="button"
          onClick={() => router.push('/supplier/support')}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Create Ticket
            </>
          )}
        </button>
      </div>
    </form>
  );
}

