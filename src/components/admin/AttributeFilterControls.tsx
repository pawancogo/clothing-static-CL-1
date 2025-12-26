'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Option = { id: string; name: string };
type AttributeOption = { id: string; name: string; key: string };

interface AttributeFilterControlsProps {
  productTypeOptions: Option[];
  attributeOptionsByType: Record<string, AttributeOption[]>;
  initialProductTypeId?: string;
  initialAttributeId?: string;
  initialQuery?: string;
  initialStatus?: string;
  hasActiveFilters?: boolean;
}

export function AttributeFilterControls({
  productTypeOptions,
  attributeOptionsByType,
  initialProductTypeId,
  initialAttributeId,
  initialQuery,
  initialStatus,
  hasActiveFilters = false,
}: AttributeFilterControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [productTypeId, setProductTypeId] = useState(
    initialProductTypeId ?? productTypeOptions[0]?.id ?? ''
  );
  const availableAttributes = useMemo(() => {
    if (!productTypeId) return [];
    return attributeOptionsByType[productTypeId] ?? [];
  }, [attributeOptionsByType, productTypeId]);

  const [attributeId, setAttributeId] = useState(
    initialAttributeId ?? availableAttributes[0]?.id ?? ''
  );

  // Ensure a valid attribute is selected when the product type changes.
  useEffect(() => {
    if (!availableAttributes.length) {
      setAttributeId('');
      return;
    }
    const stillValid = availableAttributes.some((attr) => attr.id === attributeId);
    if (!stillValid) {
      setAttributeId(availableAttributes[0].id);
    }
  }, [availableAttributes, attributeId]);

  // If product type options change (e.g., empty state), keep value in sync.
  useEffect(() => {
    if (!productTypeId && productTypeOptions.length > 0) {
      setProductTypeId(productTypeOptions[0].id);
    }
  }, [productTypeId, productTypeOptions]);

  const handleApply = () => {
    startTransition(() => {
      const params = new URLSearchParams();
      if (productTypeId) params.set('productTypeId', productTypeId);
      if (attributeId) params.set('attributeId', attributeId);
      if (initialQuery) params.set('q', initialQuery);
      if (initialStatus) params.set('status', initialStatus);
      const qs = params.toString();
      router.push(qs ? `/admin/attributes?${qs}` : '/admin/attributes');
    });
  };

  const handleReset = () => {
    startTransition(() => {
      router.push('/admin/attributes');
    });
  };

  const hasProductTypes = productTypeOptions.length > 0;
  const attributeSelectDisabled = !availableAttributes.length;

  return (
    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr),minmax(0,2fr),auto]">
      <div className="flex flex-col">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
          Product type
        </span>
        <div className="mt-2">
          <Select
            value={productTypeId}
            onValueChange={setProductTypeId}
            disabled={!hasProductTypes || isPending}
          >
            <SelectTrigger>
              <SelectValue placeholder="No product types available" />
            </SelectTrigger>
            <SelectContent>
              {hasProductTypes ? (
                productTypeOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="">No product types yet</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
          Attribute
        </span>
        <div className="mt-2">
          <Select
            value={attributeId}
            onValueChange={setAttributeId}
            disabled={attributeSelectDisabled || isPending}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={
                  attributeSelectDisabled ? 'No attributes for this type' : 'Choose attribute'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {attributeSelectDisabled ? (
                <SelectItem value="">No attributes for this type</SelectItem>
              ) : (
                availableAttributes.map((attr) => (
                  <SelectItem key={attr.id} value={attr.id}>
                    {attr.name} ({attr.key})
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-end gap-2 sm:flex-row md:col-span-2 lg:col-span-1">
        <Button
          type="button"
          className="flex-1"
          onClick={handleApply}
          disabled={!hasProductTypes || isPending}
        >
          {isPending ? 'Applying…' : 'Apply'}
        </Button>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={isPending}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}


