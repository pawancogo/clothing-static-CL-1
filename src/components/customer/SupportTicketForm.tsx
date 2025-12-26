'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/custom-select';

interface SupportTicketFormProps {
  orders: Array<{ id: string; orderNumber: string }>;
}

export function SupportTicketForm({ orders }: SupportTicketFormProps) {
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('order');
  const [priority, setPriority] = useState('MEDIUM');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!subject || !message) {
      toast.error('Subject and message are required');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/customer/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          subject,
          category,
          priority,
          orderId: orderId || undefined,
          message,
        }),
      });

      if (response.ok) {
        const ticket = await response.json();
        toast.success('Support ticket created');
        router.push(`/customer/support/${ticket.id}`);
        router.refresh();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to create ticket');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-lg border border-gray-200 p-6 overflow-visible">
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Subject</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Brief summary of your issue"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Category</label>
          <CustomSelect
            options={[
              { value: 'order', label: 'Order' },
              { value: 'product', label: 'Product' },
              { value: 'payment', label: 'Payment' },
              { value: 'return', label: 'Return' },
              { value: 'other', label: 'Other' },
            ]}
            value={category}
            onChange={setCategory}
            placeholder="Select category"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Priority</label>
          <CustomSelect
            options={[
              { value: 'LOW', label: 'Low' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'HIGH', label: 'High' },
              { value: 'URGENT', label: 'Urgent' },
            ]}
            value={priority}
            onChange={setPriority}
            placeholder="Select priority"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Related Order (Optional)</label>
          <CustomSelect
            options={[
              { value: '', label: 'No related order' },
              ...orders.map(order => ({ value: order.id, label: order.orderNumber })),
            ]}
            value={orderId}
            onChange={setOrderId}
            placeholder="Select order"
            searchable={orders.length > 10}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Message</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Provide detailed information about your issue"
        />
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
          disabled={isSubmitting}
          className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
        </button>
      </div>
    </form>
  );
}

