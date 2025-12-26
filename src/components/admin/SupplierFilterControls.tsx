'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type SupplierOption = { id: string; name: string };

export interface SupplierFilterConfig {
  label?: string;
}

interface SupplierFilterControlsProps {
  suppliers: SupplierOption[];
  initialSupplierId?: string | null;
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
  paramKey?: string;
  label?: string;
  wrap?: boolean;
  className?: string;
}

export function SupplierFilterControls({
  suppliers,
  initialSupplierId,
  basePath,
  preserveParams = {},
  paramKey = "org",
  label = "Supplier",
  wrap = true,
  className = "",
}: SupplierFilterControlsProps) {
  const router = useRouter();
  const supplierList = Array.isArray(suppliers) ? suppliers : [];
  const EMPTY_VALUE = "__all__";
  const [value, setValue] = useState(initialSupplierId ?? EMPTY_VALUE);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setValue(initialSupplierId ?? EMPTY_VALUE);
  }, [initialSupplierId]);

  const hasSuppliers = supplierList.length > 0;

  const buildSearchParams = (nextValue: string) => {
    const params = new URLSearchParams();
    Object.entries(preserveParams).forEach(([key, paramValue]) => {
      if (paramValue) {
        params.set(key, paramValue);
      }
    });
    if (nextValue && nextValue !== EMPTY_VALUE) {
      params.set(paramKey, nextValue);
    }
    return params.toString();
  };

  const pushSelection = (nextValue: string) => {
    startTransition(() => {
      const query = buildSearchParams(nextValue);
      router.push(query ? `${basePath}?${query}` : basePath);
    });
  };

  const content = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr),auto]">
      <div className="flex flex-col">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
          <span>{label}</span>
          {value !== EMPTY_VALUE && (
            <button
              type="button"
              onClick={() => {
                setValue(EMPTY_VALUE);
                pushSelection(EMPTY_VALUE);
              }}
              className="text-[11px] font-medium text-indigo-500 hover:text-indigo-600"
            >
              Clear
            </button>
          )}
        </div>
        <div className="mt-2">
          <Select
            value={value}
            onValueChange={(nextValue) => {
              setValue(nextValue);
              pushSelection(nextValue);
            }}
            disabled={!hasSuppliers || isPending}
          >
            <SelectTrigger>
              <SelectValue placeholder={hasSuppliers ? "All suppliers" : "No suppliers available"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={EMPTY_VALUE}>All suppliers</SelectItem>
              {supplierList.map((supplier) => (
                <SelectItem key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );

  if (!wrap) {
    return <div className={className}>{content}</div>;
  }

  return (
    <div className={`rounded-xl border border-gray-100 bg-gray-50 p-4 ${className}`}>
      {content}
    </div>
  );
}

