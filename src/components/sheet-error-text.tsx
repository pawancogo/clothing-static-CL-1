'use client';

import { useEffect, useState } from 'react';
import type { SheetErrorSummary } from '@/lib/sheet-error-checker';

export function SheetErrorText() {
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
    return (
      <div className="text-xs text-muted-foreground">
        Checking sheet status...
      </div>
    );
  }

  const hasErrors = errorSummary?.hasErrors ?? false;
  const errorCount = errorSummary?.errorCount ?? 0;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="text-xs hover:underline text-muted-foreground hover:text-foreground transition-colors"
      >
        {hasErrors ? (
          <span className="text-destructive">⚠️ Sheet Errors ({errorCount})</span>
        ) : (
          <span>✓ Sheet Status</span>
        )}
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute bottom-full left-0 mb-2 w-80 bg-background border rounded-lg shadow-lg p-4 z-50 max-h-96 overflow-y-auto">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-semibold">Sheet Status</h4>
              <button
                onClick={() => setIsOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>
            {hasErrors ? (
              <div className="space-y-2">
                <p className="text-xs text-destructive mb-2">
                  Found {errorCount} error(s) in {errorSummary?.totalSheets ?? 0} sheet(s)
                </p>
                {errorSummary?.errors.map((error, index) => (
                  <div key={index} className="p-2 bg-destructive/10 rounded border border-destructive/20">
                    <p className="text-xs font-semibold text-destructive">{error.sheetName}</p>
                    <p className="text-xs text-muted-foreground mt-1 break-words">{error.error}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">
                ✓ All sheets are valid. No errors found.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

