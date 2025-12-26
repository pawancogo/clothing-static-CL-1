'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SUPPLIER_NAV_GROUPS } from "./nav-items";
import { cn } from "@/lib/utils";

export function SupplierSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 flex-shrink-0 flex-col border-r border-gray-200 bg-white lg:flex lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)]">
      <nav className="flex-1 overflow-y-auto px-4 py-6">
        <div className="space-y-6">
          {SUPPLIER_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = item.href === '/supplier' 
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "group flex items-center rounded-lg px-3 py-2.5 text-sm transition-all duration-200 ease-in-out",
                        isActive
                          ? "bg-indigo-50 text-indigo-700 font-semibold border-l-4 border-indigo-300"
                          : "text-gray-500 font-normal hover:bg-indigo-50 hover:text-indigo-700 hover:font-medium hover:border-l-2 hover:border-indigo-200"
                      )}
                    >
                      {Icon && (
                        <Icon className={cn(
                          "mr-3 h-4 w-4 shrink-0",
                          isActive ? "text-indigo-700" : "text-gray-400 group-hover:text-indigo-600"
                        )} />
                      )}
                      <span className="flex-1">{item.label}</span>
                      {item.badge && item.badge > 0 && (
                        <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-medium text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>
    </aside>
  );
}

