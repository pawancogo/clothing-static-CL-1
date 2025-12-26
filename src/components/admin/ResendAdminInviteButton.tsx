'use client';

import { useState } from 'react';
import { ActionButton } from '@/components/ui';

type Props = {
  userId: string;
  disabled?: boolean;
};

export function ResendAdminInviteButton({ userId, disabled = false }: Props) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');

  const handleResend = async () => {
    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('/api/admin/invite/resend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus('error');
        setMessage(data.error || 'Failed to resend invitation');
        return;
      }

      setStatus('success');
      setMessage('Invitation sent!');
    } catch (error: any) {
      setStatus('error');
      setMessage(error.message || 'Failed to resend invitation');
    } finally {
      setTimeout(() => {
        setStatus('idle');
        setMessage('');
      }, 4000);
    }
  };

  const isLoading = status === 'loading';

  return (
    <div className="flex flex-col">
      <ActionButton
        onClick={handleResend}
        disabled={disabled || isLoading}
        variant="secondary"
        className="min-w-[110px]"
      >
        {isLoading ? 'Sending...' : 'Resend Invite'}
      </ActionButton>
      {message && (
        <span
          className={`mt-1 text-xs ${
            status === 'error' ? 'text-red-600' : 'text-emerald-600'
          }`}
        >
          {message}
        </span>
      )}
    </div>
  );
}





