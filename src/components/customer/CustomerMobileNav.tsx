'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { CUSTOMER_NAV_ITEMS } from './nav-items';
import { cn } from '@/lib/utils';

interface CustomerMobileNavProps {
  badgeCounts?: Record<string, number>;
}

export function CustomerMobileNav({ badgeCounts }: CustomerMobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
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
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed bottom-4 right-4 z-50 bg-purple-600 dark:bg-purple-600 text-white p-4 rounded-full hover:bg-purple-700 dark:hover:bg-purple-700 hover:scale-110 active:scale-95 transition-all duration-200"
        aria-label="Toggle menu"
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {isOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-black/60 dark:bg-black/60 z-40"
            onClick={() => setIsOpen(false)}
          />
          <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-[#060319] border-t border-gray-200 dark:border-white/20 z-50 max-h-[80vh] overflow-y-auto">
            <div className="p-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">My Account</h3>
              <div className="space-y-1.5">
                {CUSTOMER_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeItem?.href === item.href;
                  const badge = badgeCounts?.[item.href] ?? item.badge;
                  
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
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
              </div>
            </div>
          </nav>
        </>
      )}
    </>
  );
}

