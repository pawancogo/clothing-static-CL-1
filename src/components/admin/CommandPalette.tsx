'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { AdminNavItem } from './nav-items';

interface CommandPaletteProps {
  userName: string;
  items: AdminNavItem[];
}

export function CommandPalette({ userName, items }: CommandPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === 'Escape') {
        close();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close]);

  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase())
  );

  const handleNavigate = (href: string) => {
    router.push(href);
    close();
  };

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 py-12 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-gray-400" />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Jump to anywhere (⌘K)"
            className="flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-slate-100"
          />
          <kbd className="rounded-md border border-gray-200 px-2 py-1 text-[10px] text-gray-500 dark:border-slate-700 dark:text-slate-400">
            ESC
          </kbd>
        </div>
        <div className="max-h-80 overflow-auto py-2">
          {filteredItems.length === 0 && (
            <p className="px-4 py-6 text-center text-xs text-gray-500 dark:text-slate-400">
              No matches for "{search}"
            </p>
          )}
          {filteredItems.map((item) => (
            <button
              key={item.href}
              onClick={() => handleNavigate(item.href)}
              className="flex w-full items-center justify-between px-4 py-2 text-left text-sm text-gray-700 transition hover:bg-gray-50 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span>{item.label}</span>
              <span className="text-xs text-gray-400">{item.href}</span>
            </button>
          ))}
        </div>
        <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500 dark:border-slate-800 dark:text-slate-400">
          Signed in as <span className="font-medium text-gray-700 dark:text-slate-100">{userName}</span>
        </div>
      </div>
    </div>
  );
}

