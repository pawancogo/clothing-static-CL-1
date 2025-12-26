'use client';

import { useEffect, useState } from 'react';
import { getSubscriptionStatus, type SubscriptionStatus } from '@/lib/subscription';

export function SubscriptionWarning() {
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);

  useEffect(() => {
    // Only check on client side since we're using process.env
    try {
      const subscriptionStatus = getSubscriptionStatus();
      setStatus(subscriptionStatus);
      
      // Debug logging (remove in production if needed)
      if (process.env.NODE_ENV === 'development') {
        console.log('Subscription status:', subscriptionStatus);
        console.log('SUBSCRIPTION_EXPIRY env:', process.env.NEXT_PUBLIC_SUBSCRIPTION_EXPIRY || process.env.SUBSCRIPTION_EXPIRY);
      }
    } catch (error) {
      console.error('Error getting subscription status:', error);
    }
  }, []);

  // Only show warning if subscription is active but expiring soon (less than 30 days)
  if (!status || !status.isActive || status.daysRemaining === null || status.daysRemaining >= 30) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 bg-orange-500 text-white rounded text-xs font-medium whitespace-nowrap">
      <span>⚠️</span>
      <span>
        {status.daysRemaining} {status.daysRemaining === 1 ? 'day' : 'days'} left
      </span>
    </div>
  );
}

