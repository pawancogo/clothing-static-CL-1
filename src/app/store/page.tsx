'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface SheetStatus {
  sheetName: string;
  status: 'valid' | 'error' | 'missing';
  rowCount?: number;
  columnCount?: number;
  columnNames?: string[];
  error?: string;
}

interface SheetStatusResponse {
  overallStatus: 'healthy' | 'has_errors' | 'has_missing';
  totalSheets: number;
  validSheets: number;
  errorSheets: number;
  missingSheets: number;
  sheets: SheetStatus[];
  timestamp: string;
}

export default function StorePage() {
  const [status, setStatus] = useState<SheetStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const [openSheetAccordion, setOpenSheetAccordion] = useState<string | null>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await fetch('/api/sheet-status');
        if (response.ok) {
          const data = await response.json();
          setStatus(data);
        } else {
          setError('Failed to fetch sheet status');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch sheet status');
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-sm font-medium">Sheet Status</h1>
            <Link href="/" className="text-sm hover:underline">
              ← Back to Home
            </Link>
          </div>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-sm text-muted-foreground">Loading sheet status...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !status) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-sm font-medium mb-4">Sheet Status</h1>
          <div className="text-sm">
            <p>{error || 'Failed to load sheet status'}</p>
          </div>
          <Link href="/" className="mt-4 inline-block text-sm hover:underline">
            ← Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-sm font-medium">Sheet Status</h1>
          <Link href="/" className="text-sm hover:underline">
            ← Back to Home
          </Link>
        </div>

        {/* Sheets List - Styled Format */}
        <div className="bg-background border rounded-lg divide-y">
          {status.sheets.map((sheet, index) => {
            const sheetKey = `sheet-${index}`;
            const isSheetOpen = openSheetAccordion === sheetKey;
            
            return (
              <div key={index} className="border-b last:border-b-0">
                <div className="p-3 hover:bg-muted/30 transition-colors" style={{ minHeight: '80px', maxHeight: '80px', overflow: 'hidden' }}>
                  <div className="flex items-start justify-between gap-4 h-full">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">{sheet.sheetName}</span>
                        {sheet.status === 'valid' && (
                          <span className="text-xs text-green-600 dark:text-green-400">✓</span>
                        )}
                        {sheet.status === 'error' && (
                          <span className="text-xs text-destructive">⚠</span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {sheet.rowCount || 0} rows, {sheet.columnCount || 0} columns
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded ${
                        sheet.status === 'valid' 
                          ? 'bg-green-500/10 text-green-700 dark:text-green-400' 
                          : 'bg-destructive/10 text-destructive'
                      }`}>
                        {sheet.status}
                      </span>
                      <button
                        onClick={() => setOpenSheetAccordion(isSheetOpen ? null : sheetKey)}
                        className="p-1 hover:bg-muted rounded transition-colors"
                        aria-label={isSheetOpen ? 'Collapse' : 'Expand'}
                      >
                        <svg
                          className={`w-4 h-4 transition-transform ${isSheetOpen ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
                {isSheetOpen && (
                  <div className="p-3 border-t bg-muted/20">
                    <div className="space-y-3">
                      {/* Columns Section */}
                      {sheet.columnNames && sheet.columnNames.length > 0 && (
                        <div>
                          <div className="font-semibold text-xs mb-2 text-foreground">Columns ({sheet.columnNames.length}):</div>
                          <div className="flex flex-wrap gap-1">
                            {sheet.columnNames.map((col, idx) => (
                              <span key={idx} className="text-xs px-2 py-1 bg-background border rounded">
                                {col}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Errors Section */}
                      {sheet.status === 'error' && sheet.error && (
                        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded text-xs">
                          <div className="font-semibold mb-2 text-destructive">Error:</div>
                          <div className="space-y-2">
                            {(() => {
                              // Parse and format the error message for better readability
                              const errorText = sheet.error;
                              
                              // Check if it's a validation error with row numbers (format: "0.id: Invalid input...")
                              if (errorText.includes('Invalid data in sheet')) {
                                // Extract the main error message
                                const mainMatch = errorText.match(/Invalid data in sheet "([^"]+)":\s*(.+)/);
                                if (mainMatch) {
                                  const [, sheetName, errors] = mainMatch;
                                  
                                  // Split by pattern: "rowNum.fieldName: error message,"
                                  // Match pattern like "0.id: Invalid input: expected string, received undefined"
                                  const errorPattern = /(\d+)\.(\w+):\s*Invalid input:\s*expected\s+(\w+),\s*received\s+(\w+)/g;
                                  const matches = Array.from(errors.matchAll(errorPattern));
                                  
                                  if (matches.length > 0) {
                                    // Group errors by row
                                    const rowErrors: Record<string, Array<{field: string, expected: string, received: string}>> = {};
                                    matches.forEach(match => {
                                      const [, rowNum, field, expected, received] = match;
                                      const rowKey = `${sheet.sheetName}-row-${rowNum}`;
                                      const displayRow = `Row ${parseInt(rowNum) + 1}`; // Convert 0-indexed to 1-indexed
                                      if (!rowErrors[rowKey]) {
                                        rowErrors[rowKey] = [];
                                      }
                                      rowErrors[rowKey].push({
                                        field,
                                        expected,
                                        received
                                      });
                                    });
                                    
                                    // Display grouped by row with accordion
                                    return (
                                      <div className="space-y-2">
                                        {Object.entries(rowErrors).map(([rowKey, fields]) => {
                                          const rowDisplay = `Row ${parseInt(rowKey.split('-row-')[1]) + 1}`;
                                          const isOpen = openAccordion === rowKey;
                                          
                                          return (
                                            <div key={rowKey} className="border border-destructive/30 rounded">
                                              <button
                                                onClick={() => setOpenAccordion(isOpen ? null : rowKey)}
                                                className="w-full p-2 flex items-center justify-between hover:bg-destructive/5 transition-colors text-left"
                                              >
                                                <div className="font-medium text-destructive">{rowDisplay}</div>
                                                <svg
                                                  className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                                                  fill="none"
                                                  stroke="currentColor"
                                                  viewBox="0 0 24 24"
                                                >
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                              </button>
                                              {isOpen && (
                                                <div className="p-3 border-t border-destructive/30 bg-background/50">
                                                  <div className="space-y-2">
                                                    {fields.map((item, idx) => (
                                                      <div key={idx} className="p-2 bg-muted/30 rounded">
                                                        <div className="font-medium text-sm mb-1 text-destructive">{item.field}</div>
                                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                                          <div>
                                                            <div className="text-muted-foreground mb-1">Expected:</div>
                                                            <div className="font-medium text-green-600 dark:text-green-400 bg-green-500/10 px-2 py-1 rounded">
                                                              {item.expected}
                                                            </div>
                                                          </div>
                                                          <div>
                                                            <div className="text-muted-foreground mb-1">Received:</div>
                                                            <div className="font-medium text-destructive bg-destructive/10 px-2 py-1 rounded">
                                                              {item.received || '(empty)'}
                                                            </div>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    ))}
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    );
                                  }
                                }
                              }
                              
                              // Fallback: try to split by comma if it's a long error
                              if (errorText.includes(', ') && errorText.split(', ').length > 3) {
                                const parts = errorText.split(', ');
                                return (
                                  <div className="space-y-1 max-h-48 overflow-y-auto">
                                    {parts.map((part, idx) => (
                                      <div key={idx} className="pl-2 border-l-2 border-destructive/30 text-destructive text-xs">
                                        {part.trim()}
                                      </div>
                                    ))}
                                  </div>
                                );
                              }
                              
                              // Default: show as-is with line breaks
                              return (
                                <div className="text-destructive whitespace-pre-wrap break-words">
                                  {errorText}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Summary - Simple Text */}
        <div className="mt-4 pt-4 border-t text-sm text-muted-foreground">
          Summary: {status.totalSheets} sheets total | {status.validSheets} valid | {status.errorSheets} errors
        </div>
      </div>
    </div>
  );
}

