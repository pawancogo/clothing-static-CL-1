'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { CustomSelect } from '@/components/custom-select';

interface FilterFieldProps {
  label: string;
  id: string;
  paramName: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}

export function FilterField({
  label,
  id,
  paramName,
  value,
  options,
  placeholder = 'All',
}: FilterFieldProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleChange = (newValue: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newValue) {
      params.set(paramName, newValue);
    } else {
      params.delete(paramName);
    }
    params.set('page', '1');
    router.push(`/admin/users?${params.toString()}`);
  };

  const handleClear = () => {
    handleChange('');
  };

  return (
    <div className="relative">
      <Label htmlFor={id} className="text-xs mb-1">
        {label}
      </Label>
      <div className="relative">
        <CustomSelect
          options={[
            { value: '', label: placeholder },
            ...options,
          ]}
          value={value || ''}
          onChange={handleChange}
          placeholder={placeholder}
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none z-10"
            aria-label={`Clear ${label}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

