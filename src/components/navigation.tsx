'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Cart } from './cart';
import { SearchBar } from './search-bar';
import { CompanyLogo } from './company-logo';
import { SubscriptionWarning } from './subscription-warning';
import { useAuth } from '@/components/auth/AuthProvider';
import { logout } from '@/lib/auth/client';
import { userHasSupplierRole } from '@/lib/auth/roles';
import { ThemeToggle } from './ui/theme-toggle';

export function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { authenticated, user, loading, refresh } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await logout();
      await refresh();
      router.push('/auth/login');
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <nav className="border-b bg-background sticky top-0 z-30">
      <div className="container mx-auto px-3 sm:px-4 md:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-3 md:gap-4">
          <CompanyLogo companyName="Indian Clothing" />

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-2 md:gap-2.5 lg:gap-3 flex-1 justify-end min-w-0">
            {!userHasSupplierRole(user?.roles) && (
              <>
                <div className="flex-1 min-w-[220px] sm:min-w-[260px] lg:min-w-[320px] xl:min-w-[420px] 2xl:min-w-[520px]">
                  <Suspense fallback={<div className="h-10 w-full bg-muted animate-pulse rounded" />}>
                    <SearchBar />
                  </Suspense>
                </div>
                <Link
                  href="/products"
                  className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors whitespace-nowrap no-underline"
                >
                  Shop
                </Link>
                <Link
                  href="/contact"
                  className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors whitespace-nowrap no-underline"
                >
                  Contact
                </Link>
                <SubscriptionWarning />
              </>
            )}
            <ThemeToggle />
            {!loading && (
              authenticated ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground hidden lg:inline">
                    Hi, {user?.name || 'User'}
                  </span>
                  <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="px-3 py-2 text-sm rounded border border-transparent hover:border-foreground transition-colors disabled:opacity-60"
                  >
                    {isLoggingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/auth/login"
                    className="px-3 py-2 text-sm rounded border border-transparent hover:border-foreground transition-colors no-underline"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/auth/register"
                    className="px-3 py-2 text-sm rounded bg-foreground text-background hover:opacity-80 transition-opacity no-underline"
                  >
                    Register
                  </Link>
                </div>
              )
            )}
            {!userHasSupplierRole(user?.roles) && <Cart />}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 hover:bg-muted rounded transition-colors"
              aria-label="Toggle menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t py-4 space-y-4">
            <Suspense fallback={<div className="h-10 w-full bg-muted animate-pulse rounded" />}>
              <SearchBar />
            </Suspense>
            <div className="flex flex-col gap-2">
              <Link
                href="/products"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
              >
                Shop
              </Link>
              <Link
                href="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
              >
                Contact
              </Link>
              <div className="px-4 py-2">
                <SubscriptionWarning />
              </div>
              {!loading && (
                authenticated ? (
                  <div className="px-4 py-2 space-y-2 border-t">
                    <p className="text-sm text-muted-foreground">
                      Signed in as<br /><span className="font-medium">{user?.email}</span>
                    </p>
                    <button
                      onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                      disabled={isLoggingOut}
                      className="w-full text-center px-4 py-2 text-sm rounded border border-transparent hover:border-foreground transition-colors disabled:opacity-60"
                    >
                      {isLoggingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-2 flex flex-col gap-2 border-t">
                    <Link
                      href="/auth/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full text-center px-4 py-2 text-sm rounded border border-transparent hover:border-foreground transition-colors no-underline"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/auth/register"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full text-center px-4 py-2 text-sm rounded bg-foreground text-background hover:opacity-80 transition-opacity no-underline"
                    >
                      Register
                    </Link>
                  </div>
                )
              )}
              <div className="px-4 py-2 flex flex-col gap-3">
                <ThemeToggle />
                <Cart />
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}

