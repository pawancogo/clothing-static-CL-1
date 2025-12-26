import type { ReactNode } from "react";
import Link from "next/link";

export interface DashboardNavItem {
  label: string;
  href: string;
}

interface DashboardShellProps {
  sidebar: ReactNode;
  topbar: ReactNode;
  mobileNavItems?: DashboardNavItem[];
  children: ReactNode;
}

export function DashboardShell({
  sidebar,
  topbar,
  mobileNavItems = [],
  children,
}: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {topbar}

      <div className="flex">
        <div className="hidden lg:block">{sidebar}</div>

        <div className="flex flex-1 flex-col overflow-hidden">
          {mobileNavItems.length > 0 && (
            <nav className="border-b border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 lg:hidden">
              <div className="flex flex-wrap gap-3">
                {mobileNavItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700 transition hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>
          )}

          <main className="flex-1 overflow-y-auto bg-gray-50 p-4 sm:p-6 lg:p-8 dark:bg-slate-950">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

