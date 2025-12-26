'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface TicketReplyFormProps {
  ticketId: string;
}

export function TicketReplyForm({ ticketId }: TicketReplyFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('Message cannot be empty');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/support/tickets/${ticketId}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ body: message.trim() }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to send reply');
          return;
        }

        toast.success('Reply sent');
        setMessage('');
        router.refresh();
      } catch (error) {
        console.error('Ticket reply error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <Label htmlFor="reply">Reply</Label>
          <Textarea
            id="reply"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your response..."
            disabled={isPending}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Sending...' : 'Send Reply'}
          </Button>
        </div>
      </form>
    </div>
  );
}

