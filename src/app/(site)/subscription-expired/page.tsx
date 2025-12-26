import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Subscription Expired',
  description: 'This site subscription has expired',
  robots: 'noindex, nofollow',
};

export default function SubscriptionExpiredPage() {
  // Get admin email from environment variables
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || process.env.ADMIN_EMAIL;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 sm:px-6">
      <div className="max-w-md w-full text-center space-y-4 sm:space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">Subscription Expired</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            This website&apos;s subscription has expired. Please contact the site administrator to renew access.
          </p>
        </div>

        {/* Show admin email contact if available */}
        {adminEmail && (
          <div className="bg-muted/50 rounded-lg p-4 sm:p-6">
            <p className="text-sm sm:text-base font-semibold mb-2 text-foreground">
              Contact Administrator:
            </p>
            <a
              href={`mailto:${adminEmail}?subject=${encodeURIComponent('Subscription Renewal Request')}`}
              className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded hover:underline decoration-2 underline-offset-2 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all text-sm sm:text-base font-medium"
            >
              {adminEmail}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

