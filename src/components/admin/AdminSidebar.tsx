'use client';

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ADMIN_ROLE_OPTIONS, isAdminRole, userHasAdminRole } from "@/lib/auth/roles";
import { getAccessibleNavGroups } from "./nav-access";
import { AdminUserSummary } from "./types";
import {
  Activity,
  Bell,
  BookOpen,
  Boxes,
  Building2,
  Clock3,
  CreditCard,
  ChevronDown,
  ChevronRight,
  FileText,
  Headphones,
  Heart,
  IdCard,
  Image,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Layers,
  LineChart,
  ListOrdered,
  MapPin,
  MessageCircle,
  Package,
  Paperclip,
  Percent,
  Receipt,
  ReceiptText,
  RotateCcw,
  Route,
  Sparkles,
  Settings as SettingsIcon,
  Shapes,
  Shield,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Undo2,
  Upload,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";

const NAV_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  "/admin": LayoutDashboard,
  "/admin/analytics": LineChart,
  "/admin/notifications": Bell,
  "/admin/admins": ShieldCheck,
  "/admin/users": Users,
  "/admin/suppliers": Store,
  "/admin/organizations": Building2,
  "/admin/organization-users": UserCog,
  "/admin/roles": IdCard,
  "/admin/permissions": KeyRound,
  "/admin/product-types": Layers,
  "/admin/attributes": KeyRound,
  "/admin/products": Package,
  "/admin/categories": Shapes,
  "/admin/brands": Tag,
  "/admin/product-variants": Boxes,
  "/admin/product-images": Image,
  "/admin/variant-images": ImagePlus,
  "/admin/hero-slides": Sparkles,
  "/admin/orders": ShoppingBag,
  "/admin/order-items": ListOrdered,
  "/admin/payments": CreditCard,
  "/admin/shipping-addresses": MapPin,
  "/admin/delivery-logs": Route,
  "/admin/delivery-charges": Receipt,
  "/admin/returns": RotateCcw,
  "/admin/return-items": Undo2,
  "/admin/return-images": Image,
  "/admin/return-status-logs": Clock3,
  "/admin/support": Headphones,
  "/admin/ticket-messages": MessageCircle,
  "/admin/ticket-attachments": Paperclip,
  "/admin/supplier-payouts": Wallet,
  "/admin/transactions": ReceiptText,
  "/admin/commission-settings": Percent,
  "/admin/cart-items": ShoppingCart,
  "/admin/wishlist-items": Heart,
  "/admin/system-health": Activity,
  "/admin/audit-logs": FileText,
  "/admin/file-uploads": Upload,
  "/admin/verification-tokens": Shield,
  "/admin/settings": SettingsIcon,
  "/admin/documentation": BookOpen,
};

const ADMIN_ROLE_LABEL_MAP = ADMIN_ROLE_OPTIONS.reduce<Record<string, string>>((acc, option) => {
  acc[option.slug] = option.label;
  return acc;
}, {});

export function AdminSidebar({ user }: { user: AdminUserSummary }) {
  const pathname = usePathname();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const hasAdminRole = userHasAdminRole(user.roles);
  const adminRoleLabels = hasAdminRole
    ? (user.roles ?? [])
        .filter(isAdminRole)
        .map((role) => ADMIN_ROLE_LABEL_MAP[role] ?? role)
    : [];
  const displayedRoles =
    adminRoleLabels.length > 0
      ? adminRoleLabels
      : (user.roles ?? []);
  
  // Memoize visibleGroups to prevent unnecessary re-renders
  // Use a stable key based on user properties
  const userKey = useMemo(() => {
    return JSON.stringify({
      roles: user.roles?.sort(),
      permissions: user.permissions?.map(p => `${p.resource}:${p.action}`).sort(),
      email: user.email,
    });
  }, [user.roles, user.permissions, user.email]);

  const visibleGroups = useMemo(() => getAccessibleNavGroups(user), [userKey]);

  // Check if any item in a group is active
  const isGroupActive = (group: typeof visibleGroups[0]) => {
    return group.items.some((item) => {
      if (item.href === '/admin') {
        return pathname === item.href;
      }
      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    });
  };

  // Auto-expand groups with active items
  const toggleGroup = (groupLabel: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupLabel)) {
        next.delete(groupLabel);
      } else {
        next.add(groupLabel);
      }
      return next;
    });
  };

  // Initialize expanded groups based on active items
  // Only update when pathname changes (visibleGroups is memoized and stable)
  useEffect(() => {
    const checkGroupActive = (group: typeof visibleGroups[0]) => {
      return group.items.some((item) => {
        if (item.href === '/admin') {
          return pathname === item.href;
        }
        return pathname === item.href || pathname.startsWith(`${item.href}/`);
      });
    };
    
    const activeGroups = visibleGroups
      .filter((group) => checkGroupActive(group))
      .map((group) => group.label);
    
    // Only update if the active groups have changed
    setExpandedGroups((prev) => {
      const prevArray = Array.from(prev).sort();
      const newArray = activeGroups.sort();
      if (prevArray.length !== newArray.length || 
          !prevArray.every((val, idx) => val === newArray[idx])) {
        return new Set(activeGroups);
      }
      return prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]); // Only depend on pathname - visibleGroups is memoized and stable

  return (
    <aside className="hidden lg:flex lg:w-64 xl:w-72 flex-col border-r border-gray-200 bg-white text-gray-900 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 lg:sticky lg:top-[64px] lg:h-[calc(100vh-64px)]">
      <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-slate-400">
          Control Center
        </p>
        <p className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">
          {user.name || user.email}
        </p>
        <p className="text-sm text-gray-500 truncate dark:text-slate-300">
          {user.email}
        </p>
        {displayedRoles.length > 0 && (
          <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {displayedRoles.join(" · ")}
          </p>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-6 scroll-smooth">
        <div className="space-y-4">
          {visibleGroups.map((group) => {
            const isExpanded = expandedGroups.has(group.label);
            const hasActiveItem = isGroupActive(group);
            
            return (
              <div key={group.label}>
                <button
                  onClick={() => toggleGroup(group.label)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 mb-2 text-sm font-bold uppercase tracking-wider transition-colors",
                    hasActiveItem
                      ? "text-indigo-700 dark:text-indigo-300"
                      : "text-gray-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                  )}
                >
                  <span>{group.label}</span>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {isExpanded && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const isActive = item.href === '/admin' 
                        ? pathname === item.href
                        : pathname === item.href || pathname.startsWith(`${item.href}/`);
                      const Icon = NAV_ICONS[item.href];
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            "group flex items-center rounded-lg px-3 py-3 text-sm transition-all duration-200 ease-in-out",
                            isActive
                              ? "bg-indigo-50 text-indigo-700 font-semibold border-l-4 border-indigo-300 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-400/60"
                              : "text-gray-500 font-normal hover:bg-indigo-50 hover:text-indigo-700 hover:font-medium hover:border-l-2 hover:border-indigo-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                          )}
                        >
                          {Icon && (
                            <Icon
                              className={cn(
                                "mr-3 h-4 w-4 shrink-0 transition-colors",
                                isActive
                                  ? "text-indigo-700 dark:text-indigo-300"
                                  : "text-gray-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-white"
                              )}
                            />
                          )}
                          <span className="flex-1">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
