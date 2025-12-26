'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Pagination as BasePagination } from '../ui/pagination';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath?: string;
  perPage?: number;
  perPageOptions?: number[];
  totalItems?: number;
  searchParams?: Record<string, string | string[] | undefined>;
  onPageChange?: () => void;
}

export function Pagination({
  currentPage,
  totalPages,
  basePath,
  perPage,
  perPageOptions,
  totalItems,
  searchParams: controlledSearchParams,
  onPageChange,
}: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentSearchParams = useSearchParams();

  const buildUrl = (overrides: Record<string, string | null>) => {
    const params = new URLSearchParams();

    if (controlledSearchParams) {
      Object.entries(controlledSearchParams).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((v) => {
            if (v != null) params.append(key, v);
          });
        } else if (value != null) {
          params.set(key, value);
        }
      });
    } else {
      currentSearchParams.forEach((value, key) => {
        params.set(key, value);
      });
    }

    Object.entries(overrides).forEach(([key, value]) => {
      if (value === null) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    const query = params.toString();
    const targetPath = basePath || pathname;
    return query ? `${targetPath}?${query}` : targetPath;
  };

  const handlePageChange = (page: number) => {
    const newUrl = buildUrl({ page: String(page) });
    router.push(newUrl);

    window.dispatchEvent(new Event('pagechange'));
    if (onPageChange) {
      setTimeout(() => onPageChange(), 100);
    }
  };

  const handlePerPageChange = (nextPerPage: number) => {
    const newUrl = buildUrl({
      perPage: String(nextPerPage),
      page: "1",
    });
    router.push(newUrl);
    window.dispatchEvent(new Event('pagechange'));
  };

  return (
    <BasePagination
      currentPage={currentPage}
      totalPages={totalPages}
      onPageChange={handlePageChange}
      perPage={perPage}
      perPageOptions={perPageOptions}
      onPerPageChange={perPage ? handlePerPageChange : undefined}
      totalItems={totalItems}
    />
  );
}
