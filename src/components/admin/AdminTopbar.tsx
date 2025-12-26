'use client';

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NotificationBell } from "./NotificationBell";

export function AdminTopbar({ userName }: { userName: string }) {
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch (error) {
      console.error("Failed to log out", error);
    } finally {
      window.location.href = "/auth/login";
    }
  };

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white/90 px-5 py-3 shadow-md backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-slate-800 dark:bg-slate-900/80 sm:px-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gray-400 dark:text-slate-400">
          Admin Console
        </p>
        <p className="text-xl font-semibold text-gray-900 dark:text-white">
          Admin workspace
        </p>
      </div>
      <div className="flex items-center gap-3">
        <NotificationBell />
        <ThemeToggle />
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-3 rounded-full border border-gray-300 bg-white px-5 py-3 text-base font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="font-semibold text-gray-900 dark:text-white">{userName}</span>
            <svg
              className="h-4 w-4 text-gray-500 dark:text-slate-300"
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
              className="absolute right-0 z-20 mt-3 w-56 rounded-2xl border border-gray-100 bg-white/95 py-2 text-base shadow-xl dark:border-slate-800 dark:bg-slate-900"
              role="menu"
              aria-label="User menu"
            >
              <Link
                href="/admin/profile"
                className="block px-4 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMenuOpen(false)}
              >
                Profile
              </Link>
              <Link
                href="/admin/orders"
                className="block px-4 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMenuOpen(false)}
              >
                Orders
              </Link>
              <Link
                href="/admin/settings"
                className="block px-4 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMenuOpen(false)}
              >
                Settings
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


