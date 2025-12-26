'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Loader2, Database, User, Package } from 'lucide-react';

export default function SeedConsolePage() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleSeed = async (type: 'superadmin' | 'categories') => {
    setLoading(type);
    try {
      const response = await fetch(`/api/seed/${type}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || `${type} seeded successfully!`);
      } else {
        toast.error(data.error || `Failed to seed ${type}`);
      }
    } catch (error: any) {
      toast.error(error.message || `Error seeding ${type}`);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Database Seed Console
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Seed your database with initial data. This console is available without authentication for development purposes.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Superadmin Seed Card */}
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="h-5 w-5 text-purple-600" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Seed Superadmin</h2>
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Create or update the superadmin user account
          </p>
          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg space-y-2 text-sm mb-4">
            <div>
              <span className="font-semibold">Email:</span>{' '}
              <code className="text-purple-600 dark:text-purple-400">pawancogoport@gmail.com</code>
            </div>
            <div>
              <span className="font-semibold">Password:</span>{' '}
              <code className="text-purple-600 dark:text-purple-400">PawanSuperAdmin#2025</code>
            </div>
          </div>
          <Button
            onClick={() => handleSeed('superadmin')}
            disabled={loading !== null}
            className="w-full"
            variant="default"
          >
            {loading === 'superadmin' ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Seeding...
              </>
            ) : (
              <>
                <User className="mr-2 h-4 w-4" />
                Seed Superadmin
              </>
            )}
          </Button>
        </div>

        {/* Categories Seed Card */}
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <Package className="h-5 w-5 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Seed Categories</h2>
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Seed clothing categories, attributes, and product types
          </p>
          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg text-sm mb-4">
            <p className="text-gray-600 dark:text-gray-400">
              This will create all clothing categories, attributes, and related data.
              This operation may take a few moments.
            </p>
          </div>
          <Button
            onClick={() => handleSeed('categories')}
            disabled={loading !== null}
            className="w-full"
            variant="default"
          >
            {loading === 'categories' ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Seeding...
              </>
            ) : (
              <>
                <Package className="mr-2 h-4 w-4" />
                Seed Categories
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Info Card */}
      <div className="mt-6 border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
          ⚠️ Development Console
        </h3>
        <p className="text-sm text-yellow-700 dark:text-yellow-300">
          This console is available without authentication for development purposes.
          Make sure to restrict access in production by adding authentication checks
          or removing this route entirely.
        </p>
      </div>
    </div>
  );
}

