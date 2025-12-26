'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { checkSubscription } from '@/lib/subscription';

export function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAllowed, setIsAllowed] = useState<boolean | null>(null);
  const isExpiredPage = pathname === '/subscription-expired';

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      // Skip check if already on expired page
      if (isExpiredPage) {
        setIsAllowed(true);
        return;
      }

      // Check subscription
      try {
        const subscriptionActive = checkSubscription();
        if (!subscriptionActive) {
          // Subscription expired - redirect to expired page
          router.replace('/subscription-expired');
          setIsAllowed(false);
        } else {
          setIsAllowed(true);
        }
      } catch (error) {
        // If check fails, allow access (fail open)
        console.error('Subscription check error:', error);
        setIsAllowed(true);
      }
    }, 0);
  }, [pathname, router, isExpiredPage]);

  // Show loading state while checking (or show children if on expired page)
  if (isAllowed === null && !isExpiredPage) {
    return null; // Don't render until check is complete
  }

  // If on expired page, always show it
  if (isExpiredPage) {
    return <>{children}</>;
  }

  // Only render children if subscription is active
  if (isAllowed) {
    return <>{children}</>;
  }

  // If not allowed, don't render (redirect will happen)
  return null;
}

