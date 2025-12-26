'use client';

// Login Page
// Custom authentication login page

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { login, getSession } from '@/lib/auth/client';
import { getDefaultRedirectForRoles, userHasAdminRole, userHasSupplierRole } from '@/lib/auth/roles';

type AccountType = 'customer' | 'supplier' | 'admin';

const ACCOUNT_OPTIONS: Array<{
  value: AccountType;
  label: string;
  helper: string;
}> = [
  { value: 'customer', label: 'Customer', helper: 'Shop, place orders & manage addresses' },
  { value: 'supplier', label: 'Supplier', helper: 'Manage catalog, fulfil orders & payouts' },
  { value: 'admin', label: 'Admin', helper: 'Marketplace operations & approvals' },
];

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoLogoutPending, setAutoLogoutPending] = useState(false);
  const logoutInitiated = useRef(false);

  const redirectTarget = searchParams.get('redirectTo');
  const isAdminRedirect = redirectTarget?.startsWith('/admin');
  const queryAccountType = (searchParams.get('accountType') as AccountType) || undefined;
  const initialAccountType: AccountType = isAdminRedirect
    ? 'admin'
    : queryAccountType || 'customer';
  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);

  useEffect(() => {
    if (isAdminRedirect) {
      setAccountType('admin');
    }
  }, [isAdminRedirect]);

  useEffect(() => {
    if (accountType !== 'admin' || logoutInitiated.current) {
      return;
    }

    // Ensure any existing non-admin session is cleared before accessing admin console
    logoutInitiated.current = true;
    setAutoLogoutPending(true);
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    })
      .catch(() => {
        // Ignore logout errors - user will re-authenticate anyway
      })
      .finally(() => {
        setAutoLogoutPending(false);
      });
  }, [accountType]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const getRedirectTarget = (roles?: string[]) => {
      const target = searchParams.get('redirectTo');
      if (target && target.startsWith('/') && !target.startsWith('//')) {
        return target;
      }
      return getDefaultRedirectForRoles(roles);
    };

    try {
      const result = await login(email, password, accountType);

      if (result.success) {
        if (result.requiresVerification) {
          // Get session to determine account type
          const session = await getSession();
          const roles = session.user?.roles;
          const derivedAccountType = userHasSupplierRole(roles)
            ? 'supplier'
            : userHasAdminRole(roles)
            ? 'admin'
            : undefined;
          const verifyUrl = derivedAccountType
            ? `/auth/verify?email=${encodeURIComponent(result.email || email)}&type=${derivedAccountType}`
            : `/auth/verify?email=${encodeURIComponent(result.email || email)}`;
          router.push(verifyUrl);
          return;
        }

        const session = await getSession();
        const roles = session.user?.roles;

        if (accountType === 'admin' && !userHasAdminRole(roles)) {
          setError('Invalid email or password');
          await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include',
          }).catch(() => {});
          return;
        }

        if (accountType === 'supplier' && !userHasSupplierRole(roles)) {
          setError('Invalid email or password');
          await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include',
          }).catch(() => {});
          return;
        }

        if (accountType === 'customer' && (userHasSupplierRole(roles) || userHasAdminRole(roles))) {
          setError('Invalid email or password');
          await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include',
          }).catch(() => {});
          return;
        }

        // Sync localStorage cart to server if user is a customer
        if (accountType === 'customer') {
          try {
            const localCart = typeof window !== 'undefined' 
              ? JSON.parse(localStorage.getItem('cart') || '[]')
              : [];
            
            if (localCart.length > 0) {
              // Convert localStorage cart items to sync format with price info
              const itemsToSync = localCart.map((item: any) => ({
                productId: item.id,
                productSlug: item.slug,
                quantity: item.quantity || 1,
                price: item.price, // Include price for validation
              }));

              // Sync cart to server with merge strategy
              const syncResponse = await fetch('/api/customer/cart/sync', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ 
                  items: itemsToSync,
                  mergeStrategy: 'merge' // Merge with existing server cart
                }),
              });

              if (syncResponse.ok) {
                const syncResult = await syncResponse.json();
                
                // Show warnings/errors if any
                if (syncResult.warnings && syncResult.warnings.length > 0) {
                  syncResult.warnings.forEach((w: any) => {
                    toast.warning(w.warning || w.message, {
                      description: w.productName
                    });
                  });
                }

                if (syncResult.errors && syncResult.errors.length > 0) {
                  syncResult.errors.forEach((e: any) => {
                    toast.error(e.error || 'Item could not be added', {
                      description: e.productName
                    });
                  });
                }

                if (syncResult.removedItems && syncResult.removedItems.length > 0) {
                  toast.info(`${syncResult.removedItems.length} item(s) removed from cart`, {
                    description: 'Some items are no longer available'
                  });
                }

                // Clear localStorage cart after successful sync
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('cart');
                  window.dispatchEvent(new Event('cartUpdated'));
                }
              }
            }
          } catch (error) {
            // Silently fail cart sync - don't block login, but log for debugging
            console.error('Failed to sync cart:', error);
            // Optionally show a non-blocking message
            toast.warning('Some cart items may need to be reviewed', {
              description: 'Please check your cart after login'
            });
          }
        }

        const target = getRedirectTarget(roles);
        window.location.href = target;
      } else if (result.requiresVerification) {
        // Get session to determine account type
        const session = await getSession();
        const roles = session.user?.roles;
        const accountType = userHasSupplierRole(roles) ? 'supplier' : userHasAdminRole(roles) ? 'admin' : undefined;
        const verifyUrl = accountType 
          ? `/auth/verify?email=${encodeURIComponent(result.email || email)}&type=${accountType}`
          : `/auth/verify?email=${encodeURIComponent(result.email || email)}`;
        router.push(verifyUrl);
      } else {
        // Always show generic error message for security
        setError(result.error || 'Incorrect email or password');
      }
    } catch (err) {
      // Always show generic error message for security
      setError('Incorrect email or password');
    } finally {
      setLoading(false);
    }
  };

  const heading =
    accountType === 'admin'
      ? 'Sign in to your admin account'
      : accountType === 'supplier'
      ? 'Sign in to your supplier account'
      : 'Sign in to your customer account';

  const subheading =
    accountType === 'admin'
      ? 'This console is for marketplace admins. Use your admin email and password.'
      : accountType === 'supplier'
      ? 'Use your supplier owner or team credentials.'
      : 'Access your shopping account.';

  return (
    <div className="min-h-screen auth-hero flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-foreground">
            {heading}
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            {subheading}{' '}
            {accountType !== 'admin' && (
              <>
                Or{' '}
                <Link
                  href="/auth/register"
                  className="font-medium text-primary hover:text-primary/80"
                >
                  create a new account
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground/80">Sign in as</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ACCOUNT_OPTIONS.map((option) => {
              const disabled = isAdminRedirect && option.value !== 'admin';
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => !disabled && setAccountType(option.value)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    accountType === option.value
                      ? 'border-primary bg-primary/10 text-primary shadow-sm'
                      : 'border-border text-muted-foreground hover:border-foreground/30'
                  } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  <p>{option.label}</p>
                  <p className="text-xs font-normal text-muted-foreground/80">{option.helper}</p>
                </button>
              );
            })}
          </div>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-border placeholder-muted-foreground text-foreground rounded-t-md focus:outline-none focus:ring-primary/40 focus:border-primary focus:z-10 sm:text-sm bg-white/90"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="relative">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 pr-10 border border-border placeholder-muted-foreground text-foreground rounded-b-md focus:outline-none focus:ring-primary/40 focus:border-primary focus:z-10 sm:text-sm bg-white/90"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-primary focus:ring-primary border-border rounded"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-foreground">
                Remember me
              </label>
            </div>

            <div className="text-sm">
              <Link
                href={`/auth/forgot-password?accountType=${accountType}`}
                className="font-medium text-primary hover:text-primary/80"
              >
                Forgot your password?
              </Link>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading || autoLogoutPending}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-semibold rounded-md text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {autoLogoutPending
                ? 'Preparing admin session...'
                : loading
                  ? 'Signing in...'
                  : 'Sign in'}
            </button>
            {autoLogoutPending && (
              <p className="mt-2 text-center text-xs text-muted-foreground/80">
                Existing session cleared to access the admin console.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

