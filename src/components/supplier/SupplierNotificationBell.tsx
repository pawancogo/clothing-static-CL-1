'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';

type SupplierNotificationSummary = {
  pendingOrders: number;
  pendingReturns: number;
  lowStockVariants: number;
  pendingPayouts: number;
  openTickets: number;
  totalAlerts: number;
};

const supplierNotificationLinks = [
  {
    key: 'pendingOrders',
    label: 'Orders pending fulfillment',
    href: '/supplier/orders?status=PENDING',
  },
  {
    key: 'pendingReturns',
    label: 'Returns awaiting review',
    href: '/supplier/returns?status=PENDING',
  },
  {
    key: 'lowStockVariants',
    label: 'Variants running low',
    href: '/supplier/inventory?status=low',
  },
  {
    key: 'pendingPayouts',
    label: 'Payouts processing',
    href: '/supplier/payouts?status=PENDING',
  },
  {
    key: 'openTickets',
    label: 'Open support tickets',
    href: '/supplier/support?status=OPEN',
  },
] as const;

export function SupplierNotificationBell() {
  const [summary, setSummary] = useState<SupplierNotificationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await fetch('/api/supplier/notifications/summary', {
          cache: 'no-store',
        });
        if (!response.ok) {
          setHasError(true);
          return;
        }
        const data = await response.json();
        setSummary(data.data);
        setHasError(false);
      } catch (error) {
        console.error('Failed to fetch supplier notifications', error);
        setHasError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
    const interval = setInterval(fetchSummary, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const totalAlerts = summary?.totalAlerts ?? 0;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        aria-label="View notifications"
      >
        <Bell className="h-5 w-5" />
        {hasError && (
          <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
            !
          </span>
        )}
        {!hasError && totalAlerts > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {totalAlerts > 9 ? '9+' : totalAlerts}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-3 w-72 rounded-2xl border border-gray-100 bg-white/95 p-4 text-sm shadow-2xl dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Notifications
            </p>
            <Link
              href="/supplier/notifications"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
              onClick={() => setOpen(false)}
            >
              View all
            </Link>
          </div>
          <div className="max-h-72 space-y-2 overflow-auto pr-1">
            {hasError && (
              <p className="py-4 text-center text-xs text-amber-600 dark:text-amber-400">
                Unable to load alerts. Try again shortly.
              </p>
            )}
            {!hasError && summary ? (
              supplierNotificationLinks
                .map((item) => ({
                  ...item,
                  count: summary[item.key as keyof SupplierNotificationSummary] as number,
                }))
                .filter((item) => item.count > 0)
                .slice(0, 5)
                .map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2 text-gray-700 transition hover:bg-gray-50 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-800"
                    onClick={() => setOpen(false)}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {item.count}
                    </span>
                  </Link>
                ))
            ) : null}
            {!hasError && summary && summary.totalAlerts === 0 && (
              <p className="py-4 text-center text-xs text-gray-500 dark:text-slate-400">
                You're all caught up!
              </p>
            )}
            {!hasError && !summary && (
              <p className="py-4 text-center text-xs text-gray-500 dark:text-slate-400">
                {loading ? 'Loading alerts…' : 'No data available.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


