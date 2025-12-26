'use client';

/**
 * Myntra-Style Navigation Bar - Exact Replica
 * 
 * Structure:
 * - Top Bar: Logo | Search (centered, large) | Wishlist | Bag | Profile
 * - Category Bar: Horizontal menu with hover mega menus
 * 
 * Design Features:
 * - Clean white background
 * - Minimal design
 * - Large centered search bar
 * - Simple hover effects
 * - Full-width mega menus
 */

import { useEffect, useState, Suspense, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  User,
  X,
  Heart,
  Search,
  Package,
  Settings,
  Moon,
  Sun,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/auth/AuthProvider';
import { logout } from '@/lib/auth/client';
import { userHasAdminRole, userHasSupplierRole } from '@/lib/auth/roles';
import { CompanyLogo } from '@/components/company-logo';
import { SearchBar } from '@/components/search-bar';
import { SmartCart } from '@/components/cart/SmartCart';
import { SubscriptionWarning } from '@/components/subscription-warning';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';

// Navigation Data Type
type NavigationCategory = {
  id: string;
  label: string;
  href: string;
  subCategories: {
    id: string;
    label: string;
    href: string;
    items: {
      label: string;
      href: string;
    }[];
  }[];
};

const MEGA_MENU_COLUMN_WIDTH = 220;
const MEGA_MENU_GAP = 32; // gap-8
const MEGA_MENU_VISIBLE_COLUMNS = 3;

// Helper function to shorten long category names
const shortenCategoryName = (name: string, maxLength: number = 20): string => {
  if (name.length <= maxLength) return name;
  
  // Common abbreviations
  const abbreviations: Record<string, string> = {
    'infants & toddlers': 'Infants',
    'infants and toddlers': 'Infants',
    'innerwear & sleepwear': 'Innerwear',
    'innerwear and sleepwear': 'Innerwear',
    'sports & active wear': 'Sports & Active',
    'sports and active wear': 'Sports & Active',
    'beauty & personal care': 'Beauty & Care',
    'beauty and personal care': 'Beauty & Care',
  };
  
  const lowerName = name.toLowerCase();
  for (const [key, value] of Object.entries(abbreviations)) {
    if (lowerName.includes(key)) {
      return name.replace(new RegExp(key, 'gi'), value);
    }
  }
  
  // If no abbreviation found, truncate with ellipsis
  return name.substring(0, maxLength - 3) + '...';
};

// Fallback navigation data - empty array (will use API data as fallback)
const FALLBACK_NAV_DATA: NavigationCategory[] = [];

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, authenticated, loading: authLoading, refresh } = useAuth();
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDesktopItem, setActiveDesktopItem] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [navCategories, setNavCategories] = useState<NavigationCategory[]>([]);
  const [navLoading, setNavLoading] = useState(true);
  const [megaMenuPositions, setMegaMenuPositions] = useState<Record<string, number>>({});

  // Handle theme toggle
  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = theme === 'system' ? systemTheme : theme;

  const handleThemeToggle = () => {
    if (currentTheme === 'dark') {
      setTheme('light');
    } else {
      setTheme('dark');
    }
  };

  // Route and role checks
  const isAdminPage = pathname?.startsWith('/admin');
  const isSupplierPage = pathname?.startsWith('/supplier');
  const isCustomerPage = !isAdminPage && !isSupplierPage;
  const isAdmin = userHasAdminRole(user?.roles);
  const isSupplier = userHasSupplierRole(user?.roles);
  const isCustomer = !isAdmin && !isSupplier;
  // Show nav on customer pages (for both logged-in customers and guests)
  const showNav = isCustomerPage;

  // Load categories from API
  useEffect(() => {
    if (!showNav) {
      setNavLoading(false);
      return;
    }

    let cancelled = false;
    const loadCategories = async () => {
      try {
        const response = await fetch('/api/categories/navigation', { credentials: 'include' });
        const payload = await response.json();
        if (!cancelled) {
          setNavCategories(payload?.data ?? []);
        }
      } catch (error) {
        console.error('Failed to load categories', error);
        if (!cancelled) {
          // Use empty fallback (categories API is the source of truth)
          setNavCategories(FALLBACK_NAV_DATA);
        }
      } finally {
        if (!cancelled) setNavLoading(false);
      }
    };

    loadCategories();
    return () => {
      cancelled = true;
    };
  }, [showNav]);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    setActiveDesktopItem(null);
  }, [pathname]);

  const handleDesktopItemEnter = (categoryId: string) => {
    setActiveDesktopItem(categoryId);
    setMegaMenuPositions((prev) => {
      if (prev[categoryId] !== undefined) return prev;
      return { ...prev, [categoryId]: 0 };
    });
  };

  const slideMegaMenu = (categoryId: string, direction: 'prev' | 'next', totalColumns: number) => {
    setMegaMenuPositions((prev) => {
      const maxIndex = Math.max(0, totalColumns - MEGA_MENU_VISIBLE_COLUMNS);
      const current = Math.min(prev[categoryId] ?? 0, maxIndex);
      const delta = direction === 'next' ? 1 : -1;
      const next = Math.min(maxIndex, Math.max(0, current + delta));
      if (next === current) return prev;
      return { ...prev, [categoryId]: next };
    });
  };

  // Close user menu when clicking outside or on other header elements
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      } else {
        // Close menu when clicking on other interactive elements (cart, search, wishlist)
        const target = event.target as HTMLElement;
        if (target.closest('[data-close-user-menu]') || 
            target.closest('form') || 
            target.closest('input') ||
            target.closest('a[href*="/customer/wishlist"]') ||
            target.closest('[data-cart-button]')) {
          setUserMenuOpen(false);
        }
      }
    };

    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [userMenuOpen]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      await refresh();
      router.push('/auth/login');
      router.refresh();
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      setIsLoggingOut(false);
      setUserMenuOpen(false);
    }
  };

  // Don't render on admin/supplier pages
  if (isAdminPage || isSupplierPage) return null;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-[80] w-full bg-white/95 dark:bg-[#060319]/95 backdrop-blur-sm shadow-lg border-b border-gray-100 dark:border-white/10"
    >
      {/* Top Bar: Logo | Search | Actions - Enhanced */}
      <div className="bg-gradient-to-r from-white via-gray-50/30 to-white dark:from-[#060319] dark:via-[#060319] dark:to-[#060319] border-b border-gray-200/50 dark:border-white/10">
        <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-6">
          <div className="flex items-center justify-between h-16 gap-3 sm:gap-4">
            {/* Left: Mobile Menu + Logo */}
            <div className="flex items-center gap-4 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="min-[1000px]:hidden h-10 w-10 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white text-gray-700 dark:text-gray-300 transition-all duration-200 rounded-lg"
                onClick={() => {
                  setMobileOpen(true);
                  setUserMenuOpen(false);
                }}
                aria-label="Toggle menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="hover:opacity-80 transition-opacity duration-200">
                <CompanyLogo companyName="Indian Clothing" />
              </div>
            </div>

            {/* Center: Search Bar - Enhanced */}
            {showNav && (
              <div className="hidden min-[600px]:flex flex-1 min-w-0 max-w-[700px] mx-auto">
                <Suspense fallback={<div className="h-10 w-full animate-pulse rounded-md bg-gray-100" />}>
                  <div className="w-full" data-close-user-menu>
                    <SearchBar onFocus={() => setUserMenuOpen(false)} />
                  </div>
                </Suspense>
              </div>
            )}

            {/* Right: Actions - Enhanced with better contrast */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
              {showNav && (
                <>
                  {/* Theme Toggle */}
                  {mounted && (
                    <Button
                      variant="ghost"
                      className="hidden min-[1000px]:inline-flex h-10 px-4 items-center gap-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15 transition-all duration-200 rounded-lg"
                      onClick={handleThemeToggle}
                      aria-label="Toggle theme"
                      title={currentTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                      {currentTheme === 'dark' ? (
                        <>
                          <Moon className="h-5 w-5" />
                          <span className="text-sm font-medium">Dark</span>
                        </>
                      ) : (
                        <>
                          <Sun className="h-5 w-5" />
                          <span className="text-sm font-medium">Light</span>
                        </>
                      )}
                    </Button>
                  )}

                  {/* Wishlist */}
                  <Link 
                    href="/customer/wishlist"
                    data-close-user-menu
                    className="hidden min-[1000px]:block"
                    onClick={() => {
                      setUserMenuOpen(false);
                      // Blur search input when clicking wishlist
                      const searchInput = document.querySelector('input[type="text"][placeholder*="Search"]') as HTMLInputElement;
                      if (searchInput) searchInput.blur();
                    }}
                  >
                    <Button 
                      variant="ghost"
                      className="h-10 px-4 flex items-center gap-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15 transition-all duration-200 rounded-lg group"
                      title="Wishlist"
                    >
                      <Heart className="h-5 w-5 text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white" />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white">
                        Wishlist
                      </span>
                    </Button>
                  </Link>

                  {/* Bag/Cart */}
                  <div 
                    className=""
                    data-close-user-menu 
                    onClick={() => {
                      setUserMenuOpen(false);
                      // Blur search input when clicking cart
                      const searchInput = document.querySelector('input[type="text"][placeholder*="Search"]') as HTMLInputElement;
                      if (searchInput) searchInput.blur();
                    }}
                  >
                    <SmartCart />
                  </div>

                  {/* Profile */}
                  {!authLoading && (
                    authenticated ? (
                      <div className="relative hidden min-[1000px]:block">
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "h-10 w-10 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15 transition-all duration-200 rounded-lg",
                            userMenuOpen && "text-gray-900 dark:text-white bg-gray-50/80 dark:bg-white/15"
                          )}
                          onClick={() => {
                            setUserMenuOpen(!userMenuOpen);
                            // Blur search input when clicking profile
                            const searchInput = document.querySelector('input[type="text"][placeholder*="Search"]') as HTMLInputElement;
                            if (searchInput) searchInput.blur();
                          }}
                          title="My Account"
                        >
                          <User className="h-5 w-5" />
                        </Button>
                        {userMenuOpen && (
                          <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200/80 dark:border-white/20 bg-white/95 dark:bg-[#060319]/95 backdrop-blur-sm shadow-2xl py-2 z-[120] animate-in fade-in slide-in-from-top-1 duration-200">
                            <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10 bg-gradient-to-r from-gray-50 to-white dark:from-[#060319] dark:to-[#060319]">
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.name || 'User'}</p>
                              <p className="text-xs text-gray-600 dark:text-gray-400 truncate mt-0.5">{user?.email}</p>
                            </div>
                            <Link
                              href="/customer"
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-white/10 hover:text-blue-700 dark:hover:text-blue-400 transition-all duration-200 rounded-md mx-1"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <User className="h-4 w-4 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                              My Account
                            </Link>
                            <Link
                              href="/customer/orders"
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-white/10 hover:text-blue-700 dark:hover:text-blue-400 transition-all duration-200 rounded-md mx-1"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <Package className="h-4 w-4 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                              Orders
                            </Link>
                            <Link
                              href="/customer/wishlist"
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-white/10 hover:text-blue-700 dark:hover:text-blue-400 transition-all duration-200 rounded-md mx-1"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <Heart className="h-4 w-4 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                              Wishlist
                            </Link>
                            <Link
                              href="/customer/settings"
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-white/10 hover:text-blue-700 dark:hover:text-blue-400 transition-all duration-200 rounded-md mx-1"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <Settings className="h-4 w-4 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                              Settings
                            </Link>
                            <div className="border-t border-gray-100 dark:border-white/10 my-1" />
                            <button
                              onClick={handleLogout}
                              disabled={isLoggingOut}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 rounded-md mx-1 disabled:opacity-60"
                            >
                              <LogOut className="h-4 w-4" />
                              {isLoggingOut ? 'Signing out…' : 'Sign out'}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <Link href="/auth/login?accountType=customer" className="hidden min-[1000px]:block">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-9 px-4 text-gray-700 dark:text-gray-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-white/10 font-medium transition-all duration-200 rounded-lg"
                          >
                            Sign in
                          </Button>
                        </Link>
                        <Link href="/auth/register?accountType=customer" className="hidden min-[1000px]:block">
                          <Button 
                            size="sm" 
                            className="h-9 px-4 bg-blue-700 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-700 text-white font-semibold shadow-md hover:shadow-lg transition-all duration-200 rounded-lg"
                          >
                            Register
                          </Button>
                        </Link>
                      </>
                    )
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Navigation Bar - Enhanced Myntra Style */}
      {showNav && (
        <div className="hidden min-[1000px]:block bg-white dark:bg-[#060319] border-b border-gray-200 dark:border-white/10 relative shadow-[0_2px_4px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.3)] z-[70]">
          <div className="container mx-auto px-4">
            <nav className="flex items-center justify-center gap-1 h-14 relative">
              {navLoading ? (
                <div className="flex items-center gap-8">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-5 w-24 animate-pulse bg-gray-200 rounded" />
                  ))}
                </div>
              ) : (
                navCategories.map((category) => {
                  const totalSubCategories = category.subCategories?.length || 0;
                  const hasSubCategories = totalSubCategories > 0;
                  const visibleColumns = Math.max(1, Math.min(MEGA_MENU_VISIBLE_COLUMNS, totalSubCategories || 1));
                  const maxCarouselIndex = Math.max(0, Math.ceil(totalSubCategories / MEGA_MENU_VISIBLE_COLUMNS) - 1);
                  const currentCarouselIndex = Math.min(megaMenuPositions[category.id] ?? 0, maxCarouselIndex);
                  const canSlide = totalSubCategories > visibleColumns;
                  const startIndex = currentCarouselIndex * MEGA_MENU_VISIBLE_COLUMNS;

                  // Determine if this category is active
                  // Only show as active if category was selected via navigation menu, not via filter dropdown
                  // We check if the category param exists AND if we're on the products page from navigation
                  const isAllProducts = category.id === 'all-products';
                  let isActive = false;
                  
                  if (isAllProducts) {
                    isActive = pathname === '/products' && !searchParams?.get('category');
                  } else {
                    // Extract category slug from href (e.g., "/products?category=men" -> "men")
                    const categoryMatch = category.href.match(/category=([^&]+)/);
                    const categorySlug = categoryMatch ? categoryMatch[1] : null;
                    // Only show as active if we're on products page and category matches
                    // But we'll make it less prominent to avoid confusion with filter selection
                    // The category will be active only if it's the only param (or with minimal other params)
                    const urlCategory = searchParams?.get('category');
                    const searchParamsKeys = searchParams ? Array.from(searchParams.keys()) : [];
                    const hasOtherFilters = searchParamsKeys.some(
                      key => key !== 'category' && key !== 'page' && key !== 'q'
                    );
                    // Show as active only if category matches and there are no other filters
                    // This way, if user selects category from filter dropdown, nav won't show as active
                    isActive = Boolean(categorySlug && urlCategory === categorySlug && !hasOtherFilters && pathname === '/products');
                  }

                  // For "All Products" or categories without subcategories, use simple link
                  if (!hasSubCategories) {
                    return (
                      <Link
                        key={category.id}
                        href={category.href}
                        className={cn(
                          'relative flex items-center gap-1.5 h-full px-5 text-sm font-semibold uppercase tracking-wider transition-all duration-300 whitespace-nowrap',
                          'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15',
                          isActive && 'text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10'
                        )}
                      >
                        {isActive && (
                          <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-gray-900 dark:bg-white rounded-t-full" />
                        )}
                        <span className="relative z-10 font-bold">{category.label}</span>
                      </Link>
                    );
                  }

                  // For categories with subcategories, use mega menu with navigation on click
                  return (
                    <div
                      key={category.id}
                      className="relative h-full flex items-center group"
                      onMouseEnter={() => handleDesktopItemEnter(category.id)}
                      onMouseLeave={() => setActiveDesktopItem(null)}
                    >
                      {/* Category Link - Navigate on click, show dropdown on hover */}
                      <Link
                        href={category.href}
                        onClick={() => {
                          // Close dropdown when navigating
                          setActiveDesktopItem(null);
                        }}
                        className={cn(
                          'relative flex items-center gap-1.5 h-full px-5 text-sm font-semibold uppercase tracking-wider transition-all duration-300 whitespace-nowrap cursor-pointer',
                          'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15',
                          isActive && 'text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10',
                          activeDesktopItem === category.id && 'text-gray-900 dark:text-white bg-gray-50/80 dark:bg-white/15'
                        )}
                      >
                        {/* Active indicator - Thicker line */}
                        {(isActive || activeDesktopItem === category.id) && (
                          <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-gray-900 dark:bg-white rounded-t-full" />
                        )}
                        <span className="relative z-10 font-bold">{category.label}</span>
                        <ChevronDown 
                          className={cn(
                            'h-3.5 w-3.5 transition-all duration-300 flex-shrink-0 ml-0.5 text-gray-700 dark:text-gray-300',
                            activeDesktopItem === category.id && 'rotate-180 text-gray-900 dark:text-white'
                          )} 
                        />
                      </Link>

                      {/* Mega Menu Dropdown - Enhanced Myntra Style - Always Centered on Screen */}
                      {activeDesktopItem === category.id && (
                        <>
                          {/* Blurred backdrop - covers entire viewport below header, menu appears above */}
                          <div
                            className="fixed left-0 right-0 top-[120px] bottom-0 bg-black/20 backdrop-blur-md z-40 animate-in fade-in duration-300"
                            onClick={() => setActiveDesktopItem(null)}
                            aria-hidden="true"
                          />
                          {/* Invisible bridge element to connect nav item to dropdown - fills the gap */}
                          {/* Top bar: h-16 (64px) + Category bar: h-14 (56px) = 120px total */}
                          <div
                            className="fixed left-1/2 -translate-x-1/2 top-[120px] w-[calc(100vw-2rem)] max-w-[920px] min-w-[600px] h-[1px] bg-transparent pointer-events-auto z-50"
                            onMouseEnter={() => handleDesktopItemEnter(category.id)}
                            onMouseLeave={() => setActiveDesktopItem(null)}
                          />
                          {/* Dropdown menu - positioned directly below the category nav bar */}
                          <div
                            className="fixed left-1/2 -translate-x-1/2 top-[121px] w-[calc(100vw-2rem)] max-w-[980px] min-w-[640px] h-[520px] bg-white dark:bg-[#060319] border-t-[3px] border-gray-900 dark:border-white shadow-[0_4px_20px_rgba(0,0,0,0.15)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.9)] z-50 animate-in fade-in slide-in-from-top-2 duration-300 rounded-b-3xl text-gray-900 dark:text-white"
                            onMouseEnter={() => handleDesktopItemEnter(category.id)}
                            onMouseLeave={() => setActiveDesktopItem(null)}
                          >
                            <div className="relative h-full">
                              {canSlide && (
                                <>
                                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-8 z-20">
                                    <button
                                      type="button"
                                      onClick={() => slideMegaMenu(category.id, 'prev', totalSubCategories)}
                                      className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-lg hover:shadow-xl hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
                                      aria-label="Previous subcategories"
                                      disabled={currentCarouselIndex === 0}
                                    >
                                      <ChevronLeft className="h-5 w-5" />
                                    </button>
                                  </div>
                                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-8 z-20">
                                    <button
                                      type="button"
                                      onClick={() => slideMegaMenu(category.id, 'next', totalSubCategories)}
                                      className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-lg hover:shadow-xl hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
                                      aria-label="Next subcategories"
                                      disabled={currentCarouselIndex === maxCarouselIndex}
                                    >
                                      <ChevronRight className="h-5 w-5" />
                                    </button>
                                  </div>
                                  {/* Edge strips - match dropdown box background, positioned behind content */}
                                  <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-white dark:bg-[#060319] z-0" />
                                  <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-white dark:bg-[#060319] z-0" />
                                </>
                              )}
                              {/* Scrollable Content Container */}
                              <div className="h-full overflow-hidden relative z-[1]">
                                <div className="h-full overflow-hidden">
                                  <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                                    <div className="px-10 pt-8 pb-16 bg-white dark:bg-[#060319] h-full flex flex-col">
                                      <div className="flex-1 flex flex-col justify-start pb-12">
                                        {(() => {
                                          const columnsToShow = Math.min(
                                            MEGA_MENU_VISIBLE_COLUMNS,
                                            Math.max(1, totalSubCategories - currentCarouselIndex * MEGA_MENU_VISIBLE_COLUMNS)
                                          );
                                          const renderedSubCategories = category.subCategories.slice(
                                            startIndex,
                                            startIndex + MEGA_MENU_VISIBLE_COLUMNS
                                          );
                                          const columnTemplate = `repeat(${columnsToShow}, minmax(260px, 1fr))`;

                                          return (
                                            <div
                                              className="grid gap-10 items-stretch justify-center px-20 pb-12"
                                              style={{ gridTemplateColumns: columnTemplate }}
                                            >
                                              {renderedSubCategories.map((subCategory) => (
                                                <div
                                                  key={subCategory.id}
                                                  className="flex flex-col space-y-4 min-w-[260px] rounded-2xl border border-gray-100 dark:border-white/70 bg-white/90 dark:bg-white/5 p-5 pb-7 shadow-[0_18px_40px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_55px_rgba(0,0,0,0.65)] hover:border-blue-200 dark:hover:border-white hover:shadow-[0_24px_55px_rgba(59,130,246,0.20)] dark:hover:shadow-[0_28px_60px_rgba(0,0,0,0.9)] transition-all duration-200 text-gray-900 dark:text-white"
                                                >
                                                  <Link
                                                    href={subCategory.href}
                                                    onClick={() => setActiveDesktopItem(null)}
                                                    className="text-lg font-extrabold text-gray-900 dark:text-white uppercase tracking-wide hover:text-blue-700 dark:hover:text-violet-200 transition-colors duration-200 leading-tight"
                                                    title={subCategory.label.length > 25 ? subCategory.label : undefined}
                                                  >
                                                    <span className="block break-words">{shortenCategoryName(subCategory.label, 25)}</span>
                                                  </Link>
                                                  <div className="h-0.5 w-14 bg-blue-600 rounded-full" />
                                                  <ul className="space-y-3">
                                                    {subCategory.items.map((item, idx) => (
                                                      <li key={`${item.href}-${idx}`}>
                                                        <Link
                                                          href={item.href}
                                                          onClick={() => setActiveDesktopItem(null)}
                                                          className="group flex items-center justify-between text-base text-gray-700 dark:text-gray-100 hover:text-blue-700 dark:hover:text-violet-200 transition-all duration-200 px-3 py-2 rounded-lg hover:bg-blue-50/70 dark:hover:bg-white/10 border border-transparent hover:border-blue-100 dark:hover:border-white/40"
                                                          title={item.label}
                                                        >
                                                          <span className="truncate">{item.label}</span>
                                                          <span className="text-xs text-gray-400 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-violet-200">→</span>
                                                        </Link>
                                                      </li>
                                                    ))}
                                                  </ul>
                                                </div>
                                              ))}
                                            </div>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </nav>
          </div>
        </div>
      )}

        {/* Mobile Drawer */}
        <MobileDrawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          authenticated={authenticated}
          user={user}
          isLoggingOut={isLoggingOut}
          onLogout={handleLogout}
          showNav={showNav}
          navCategories={navCategories}
        />
    </header>
  );
}

// Mobile Drawer Component
const MobileDrawer = ({
  open,
  onClose,
  authenticated,
  user,
  isLoggingOut,
  onLogout,
  showNav,
  navCategories,
}: {
  open: boolean;
  onClose: () => void;
  authenticated: boolean;
  user: { name: string | null; email: string } | null;
  isLoggingOut: boolean;
  onLogout: () => void;
  showNav: boolean;
  navCategories: NavigationCategory[];
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = theme === 'system' ? systemTheme : theme;

  const handleThemeToggle = () => {
    if (currentTheme === 'dark') {
      setTheme('light');
    } else {
      setTheme('dark');
    }
  };

  useEffect(() => {
    if (!open) {
      setExpanded({});
    }
  }, [open]);

  const toggleItem = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!open || !mounted) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 bg-black/50 z-[90] min-[1000px]:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-white dark:bg-[#060319] shadow-xl z-[100] min-[1000px]:hidden flex flex-col">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 px-4 py-4 bg-gray-50 dark:bg-[#060319]">
          <div>
            <p className="font-semibold text-lg text-gray-900 dark:text-white">Menu</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {showNav && (
            <>
              <div className="pb-4 border-b">
                <Suspense fallback={<div className="h-10 w-full animate-pulse rounded-md bg-gray-100 dark:bg-white/10" />}>
                  <SearchBar />
                </Suspense>
              </div>

              <div className="space-y-1">
                <ul className="space-y-1">
                  {navCategories.map((item: NavigationCategory) => (
                    <li key={item.id}>
                      {item.subCategories && item.subCategories.length > 0 ? (
                        <>
                          <button
                            className="flex w-full items-center justify-between rounded-md px-3 py-3 text-left font-semibold uppercase tracking-wide hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-900 dark:text-white"
                            onClick={() => toggleItem(item.id)}
                          >
                            <span>{item.label}</span>
                            <ChevronDown
                              className={cn(
                                'h-4 w-4 text-gray-400 dark:text-gray-400 transition-transform',
                                expanded[item.id] && 'rotate-180'
                              )}
                            />
                          </button>
                          {expanded[item.id] && (
                            <div className="ml-4 mt-1 space-y-2 border-l-2 border-gray-900 dark:border-white/30 pl-3">
                              {/* Add link to view all items in this category */}
                              <Link
                                href={item.href}
                                className="block font-semibold text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors mb-2"
                                onClick={onClose}
                              >
                                View All {item.label}
                              </Link>
                              {item.subCategories.map((subCategory: NavigationCategory['subCategories'][0]) => (
                                <div key={subCategory.id} className="space-y-2">
                                  <Link
                                    href={subCategory.href}
                                    className="block font-semibold text-sm text-gray-900 dark:text-white uppercase hover:text-gray-700 dark:hover:text-gray-300 transition-colors break-words"
                                    onClick={onClose}
                                    title={subCategory.label.length > 20 ? subCategory.label : undefined}
                                  >
                                    {shortenCategoryName(subCategory.label, 20)}
                                  </Link>
                                  <ul className="space-y-1">
                                    {subCategory.items.slice(0, 5).map((subItem: NavigationCategory['subCategories'][0]['items'][0], idx: number) => (
                                      <li key={`${subItem.href}-${idx}`}>
                                        <Link
                                          href={subItem.href}
                                          className="block text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white py-1 transition-colors"
                                          onClick={onClose}
                                        >
                                          {subItem.label}
                                        </Link>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <Link
                          href={item.href}
                          className="flex w-full items-center justify-between rounded-md px-3 py-3 text-left font-semibold uppercase tracking-wide hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-900 dark:text-white"
                          onClick={onClose}
                        >
                          <span>{item.label}</span>
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div className="border-t border-gray-200 dark:border-white/10 pt-4 space-y-3">
            {/* Theme Toggle */}
            {mounted && (
              <button
                onClick={handleThemeToggle}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-left text-gray-900 dark:text-white"
              >
                {currentTheme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    Light Mode
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    Dark Mode
                  </>
                )}
              </button>
            )}

            {authenticated ? (
              <>
                <div className="px-3 py-2 rounded-md bg-gray-50 dark:bg-white/5">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.name || 'User'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                </div>
                <Link
                  href="/customer"
                  className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-900 dark:text-white"
                  onClick={onClose}
                >
                  My Account
                </Link>
                <Link
                  href="/customer/orders"
                  className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-900 dark:text-white"
                  onClick={onClose}
                >
                  Orders
                </Link>
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  disabled={isLoggingOut}
                  className="w-full rounded-md px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-60 text-left"
                >
                  {isLoggingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/auth/login?accountType=customer"
                  className="block w-full rounded-md border border-gray-200 dark:border-white/20 px-4 py-2 text-center text-sm font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-900 dark:text-white"
                  onClick={onClose}
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register?accountType=customer"
                  className="block w-full rounded-md bg-gray-900 dark:bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-gray-800 dark:hover:bg-blue-700 transition-all duration-200 shadow-sm"
                  onClick={onClose}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};
