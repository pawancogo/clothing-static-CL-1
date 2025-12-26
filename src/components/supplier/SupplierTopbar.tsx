'use client';

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SupplierNotificationBell } from "./SupplierNotificationBell";

interface SupplierTopbarProps {
  user: {
    name: string | null;
    email: string;
  };
  organization?: {
    name: string;
    slug: string;
    logo?: string | null;
  } | null;
}

export function SupplierTopbar({ user, organization }: SupplierTopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      window.location.href = "/auth/login?accountType=supplier&redirectTo=/supplier";
    }
  };

  return (
    <header className="sticky top-0 z-30 flex flex-col gap-4 border-b border-gray-200 bg-white/90 px-5 py-6 shadow-lg backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <div className="flex items-center gap-3">
        {organization?.logo ? (
          <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-gray-200 shadow-sm dark:border-slate-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={organization.logo}
              alt={organization.name}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-base font-semibold text-gray-500">
            {organization?.name?.slice(0, 2).toUpperCase() ?? "OR"}
          </div>
        )}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Supplier Workspace
          </p>
          <p className="text-2xl font-semibold text-gray-900 dark:text-white">
            {organization?.name || "Your organization"}
          </p>
          {organization?.slug && (
            <p className="text-sm text-gray-500 dark:text-slate-400">{organization.slug}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SupplierNotificationBell />
        <ThemeToggle />
        <Link
          href="/"
          className="rounded-full border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          View storefront
        </Link>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-3 rounded-full border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-700 shadow-md transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {user.name || user.email}
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400">{user.email}</p>
            </div>
            <svg
              className="h-4 w-4 text-gray-500 dark:text-slate-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 z-20 mt-3 w-56 rounded-2xl border border-gray-100 bg-white/95 py-2 text-sm shadow-xl dark:border-slate-800 dark:bg-slate-900"
              role="menu"
            >
              <Link
                href="/supplier/profile"
                className="block px-4 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMenuOpen(false)}
              >
                Profile
              </Link>
              <Link
                href="/supplier/settings"
                className="block px-4 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMenuOpen(false)}
              >
                Settings
              </Link>
              <Link
                href="/supplier/support"
                className="block px-4 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMenuOpen(false)}
              >
                Support
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="mt-1 block w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

