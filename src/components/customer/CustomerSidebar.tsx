'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CUSTOMER_NAV_ITEMS } from './nav-items';
import { cn } from '@/lib/utils';

interface CustomerSidebarProps {
  badgeCounts?: Record<string, number>;
}

export function CustomerSidebar({ badgeCounts }: CustomerSidebarProps) {
  const pathname = usePathname();

  // Find the most specific matching nav item (longest path that matches)
  const getActiveItem = () => {
    let activeItem: typeof CUSTOMER_NAV_ITEMS[0] | null = null;
    let maxMatchLength = 0;

    for (const item of CUSTOMER_NAV_ITEMS) {
      if (pathname === item.href) {
        // Exact match - this is the most specific
        return item;
      }
      if (pathname.startsWith(`${item.href}/`)) {
        // Check if this is a more specific match
        if (item.href.length > maxMatchLength) {
          maxMatchLength = item.href.length;
          activeItem = item;
        }
      }
    }
    return activeItem;
  };

  const activeItem = getActiveItem();

  return (
    <aside className="hidden lg:flex flex-col w-64 min-h-screen bg-white dark:bg-[#060319] border-r border-gray-200 dark:border-white/20">
      <div className="p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">My Account</h2>
        <nav className="space-y-1.5">
          {CUSTOMER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeItem?.href === item.href;
            const badge = badgeCounts?.[item.href] ?? item.badge;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'group flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer',
                  isActive
                    ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-white border-l-[3px] border-purple-600 dark:border-purple-400'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50/80 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white'
                )}
              >
                {Icon && (
                  <Icon 
                    className={cn(
                      'h-5 w-5 flex-shrink-0 transition-all duration-200',
                      isActive
                        ? 'text-purple-600 dark:text-white'
                        : 'text-gray-500 dark:text-gray-400 group-hover:text-purple-600 dark:group-hover:text-white group-hover:scale-110'
                    )} 
                  />
                )}
                <span className="flex-1">{item.label}</span>
                {badge ? (
                  <span className={cn(
                    'ml-auto text-xs font-bold px-2.5 py-1 rounded-full transition-all duration-200',
                    isActive
                      ? 'bg-purple-600 dark:bg-purple-500 text-white'
                      : 'bg-purple-600 dark:bg-purple-600/80 text-white group-hover:bg-purple-700 dark:group-hover:bg-purple-500 group-hover:scale-110'
                  )}>
                    {badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

