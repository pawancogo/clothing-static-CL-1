'use client';

import { useEffect, useState, useRef } from 'react';
import { Bell } from 'lucide-react';
import Link from 'next/link';

interface NotificationSummary {
  pendingSuppliers: number;
  pendingProducts: number;
  pendingReturns: number;
  pendingTickets: number;
  pendingPayouts: number;
  lowStockProducts: number;
  unverifiedUsers: number;
  failedPayments: number;
  totalAlerts: number;
}

const notificationLinks = [
  { key: 'pendingSuppliers', label: 'Suppliers pending', href: '/admin/suppliers?onboardingStatus=PENDING' },
  { key: 'pendingProducts', label: 'Products awaiting approval', href: '/admin/products?status=PENDING_APPROVAL' },
  { key: 'pendingReturns', label: 'Returns pending', href: '/admin/returns?status=PENDING' },
  { key: 'pendingTickets', label: 'Support tickets open', href: '/admin/support?status=OPEN' },
  { key: 'pendingPayouts', label: 'Payouts pending', href: '/admin/finance?type=payouts&status=PENDING' },
  { key: 'lowStockProducts', label: 'Low stock variants', href: '/admin/products?filter=lowStock' },
  { key: 'unverifiedUsers', label: 'Unverified users', href: '/admin/users?emailVerified=false' },
  { key: 'failedPayments', label: 'Failed payments', href: '/admin/payments?status=FAILED' },
] as const;

export function NotificationBell() {
  const [summary, setSummary] = useState<NotificationSummary | null>(null);
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await fetch('/api/admin/notifications/summary', { cache: 'no-store' });
        if (!response.ok) {
          setHasError(true);
          return;
        }
        const data = await response.json();
        setSummary(data.data);
        setHasError(false);
      } catch (error) {
        console.error('Failed to fetch notifications', error);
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
    function handleClickOutside(event: MouseEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalAlerts = summary?.totalAlerts ?? 0;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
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
        <div className="absolute right-0 z-20 mt-3 w-72 rounded-lg border border-gray-100 bg-white p-3 text-sm shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Notifications
            </p>
            <Link
              href="/admin/notifications"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
              onClick={() => setOpen(false)}
            >
              View all
            </Link>
          </div>
          <div className="max-h-72 space-y-2 overflow-auto pr-1">
            {hasError && (
              <p className="py-4 text-center text-xs text-amber-600 dark:text-amber-400">
                Unable to load alerts. Please try again later.
              </p>
            )}
            {!hasError && summary ? (
              notificationLinks
                .map((item) => ({
                  ...item,
                  count: summary[item.key as keyof NotificationSummary] as number,
                }))
                .filter((item) => item.count > 0)
                .slice(0, 6)
                .map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex items-center justify-between rounded-md border border-gray-100 px-3 py-2 text-gray-700 transition hover:bg-gray-50 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-800"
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
                {loading ? 'Loading...' : 'No data available.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

