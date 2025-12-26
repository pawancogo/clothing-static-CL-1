'use client';

import { useEffect, useState } from 'react';
import type { SheetErrorSummary } from '@/lib/sheet-error-checker';

export function SheetErrorIndicator() {
  const [errorSummary, setErrorSummary] = useState<SheetErrorSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchErrors = async () => {
      try {
        const response = await fetch('/api/sheet-errors');
        if (response.ok) {
          const data = await response.json();
          setErrorSummary(data);
        }
      } catch (error) {
        console.error('Failed to fetch sheet errors:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchErrors();
    // Refresh every 5 minutes
    const interval = setInterval(fetchErrors, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return null;
  }

  if (!errorSummary || !errorSummary.hasErrors) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm bg-destructive/10 text-destructive hover:bg-destructive/20 rounded-md transition-colors"
      >
        <span className="relative">
          ⚠️
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground">
            {errorSummary.errorCount}
          </span>
        </span>
        <span>Sheet Errors ({errorSummary.errorCount})</span>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute bottom-full left-0 mb-2 w-80 bg-background border rounded-lg shadow-lg p-4 z-50 max-h-96 overflow-y-auto">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-semibold">Sheet Errors</h4>
              <button
                onClick={() => setIsOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {errorSummary.errors.map((error, index) => (
                <div key={index} className="p-2 bg-destructive/10 rounded border border-destructive/20">
                  <p className="text-xs font-semibold text-destructive">{error.sheetName}</p>
                  <p className="text-xs text-muted-foreground mt-1 break-words">{error.error}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

