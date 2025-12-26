// Admin Data Viewer Page
// View database data in browser

'use client';

import { useEffect, useState } from 'react';

interface DatabaseStats {
  users: number;
  organizations: number;
  roles: number;
  categories: number;
}

export default function AdminDataPage() {
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/test/db')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setStats(data.data);
        } else {
          setError(data.error || 'Failed to fetch data');
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading database stats...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">❌ Error</div>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow rounded-lg p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            Database Statistics
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-blue-50 rounded-lg p-6">
              <div className="text-blue-600 text-sm font-medium mb-2">
                Users
              </div>
              <div className="text-3xl font-bold text-blue-900">
                {stats?.users || 0}
              </div>
            </div>

            <div className="bg-green-50 rounded-lg p-6">
              <div className="text-green-600 text-sm font-medium mb-2">
                Organizations
              </div>
              <div className="text-3xl font-bold text-green-900">
                {stats?.organizations || 0}
              </div>
            </div>

            <div className="bg-purple-50 rounded-lg p-6">
              <div className="text-purple-600 text-sm font-medium mb-2">
                Roles
              </div>
              <div className="text-3xl font-bold text-purple-900">
                {stats?.roles || 0}
              </div>
            </div>

            <div className="bg-orange-50 rounded-lg p-6">
              <div className="text-orange-600 text-sm font-medium mb-2">
                Categories
              </div>
              <div className="text-3xl font-bold text-orange-900">
                {stats?.categories || 0}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Quick Links
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <a
                href="http://localhost:5555"
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                <div className="font-medium text-gray-900">Prisma Studio</div>
                <div className="text-sm text-gray-600 mt-1">
                  Open database GUI (http://localhost:5555)
                </div>
              </a>
              <a
                href="/api/test/db"
                target="_blank"
                className="block p-4 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                <div className="font-medium text-gray-900">API Endpoint</div>
                <div className="text-sm text-gray-600 mt-1">
                  View raw JSON data
                </div>
              </a>
            </div>
          </div>

          <div className="mt-6">
            <button
              onClick={() => {
                setLoading(true);
                fetch('/api/test/db')
                  .then((res) => res.json())
                  .then((data) => {
                    if (data.success) {
                      setStats(data.data);
                    }
                    setLoading(false);
                  });
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Refresh Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

