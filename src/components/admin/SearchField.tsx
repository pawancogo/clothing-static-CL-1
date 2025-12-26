'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';

interface SearchFieldProps {
  placeholder?: string;
}

export function SearchField({ placeholder = 'Search...' }: SearchFieldProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get('q') || '');

  const handleChange = (newValue: string) => {
    setValue(newValue);
    const params = new URLSearchParams(searchParams.toString());
    if (newValue.trim()) {
      params.set('q', newValue.trim());
    } else {
      params.delete('q');
    }
    params.set('page', '1');
    router.push(`/admin/users?${params.toString()}`);
  };

  const handleClear = () => {
    setValue('');
    handleChange('');
  };

  return (
    <div className="relative">
      <Input
        type="search"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="pr-8"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

