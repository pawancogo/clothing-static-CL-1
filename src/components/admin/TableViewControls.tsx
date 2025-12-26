'use client';

import { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

export type TableDensity = 'comfortable' | 'compact';

export interface TableViewPreferences {
  visibleColumns: string[];
  density: TableDensity;
}

interface TableViewControlsProps {
  storageKey: string;
  columns: Array<{ id: string; label: string }>;
  defaultPreferences: TableViewPreferences;
  onChange: (prefs: TableViewPreferences) => void;
}

export function TableViewControls({
  storageKey,
  columns,
  defaultPreferences,
  onChange,
}: TableViewControlsProps) {
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState<TableViewPreferences>(defaultPreferences);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`table-prefs-${storageKey}`);
      if (stored) {
        const parsed = JSON.parse(stored) as TableViewPreferences;
        setPreferences(parsed);
        onChange(parsed);
      } else {
        onChange(defaultPreferences);
      }
    } catch (error) {
      console.error('Failed to load table preferences', error);
      onChange(defaultPreferences);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const persist = (next: TableViewPreferences) => {
    setPreferences(next);
    localStorage.setItem(`table-prefs-${storageKey}`, JSON.stringify(next));
    onChange(next);
  };

  const toggleColumn = (columnId: string) => {
    const nextVisible = preferences.visibleColumns.includes(columnId)
      ? preferences.visibleColumns.filter((id) => id !== columnId)
      : [...preferences.visibleColumns, columnId];
    if (nextVisible.length === 0) {
      return;
    }
    persist({ ...preferences, visibleColumns: nextVisible });
  };

  const setDensity = (density: TableDensity) => {
    persist({ ...preferences, density });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
      >
        <SlidersHorizontal className="h-4 w-4" />
        View
      </button>
      {open && (
        <div className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-gray-100 bg-white p-4 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Columns
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {columns.map((column) => (
                <label key={column.id} className="flex items-center gap-2 text-xs text-gray-600 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={preferences.visibleColumns.includes(column.id)}
                    onChange={() => toggleColumn(column.id)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  {column.label}
                </label>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Density
            </p>
            <div className="mt-2 flex gap-3">
              {(['comfortable', 'compact'] as TableDensity[]).map((density) => (
                <button
                  key={density}
                  type="button"
                  onClick={() => setDensity(density)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs capitalize ${
                    preferences.density === density
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/10 dark:text-indigo-300'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {density}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

