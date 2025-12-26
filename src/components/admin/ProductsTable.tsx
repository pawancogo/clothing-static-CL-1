'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from './Pagination';
import { TableViewControls, TableViewPreferences, TableDensity } from './TableViewControls';

interface Product {
  id: string;
  name: string;
  slug: string;
  status: string;
  isActive: boolean;
  minPrice: string;
  maxPrice: string;
  createdAt: string;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  category: {
    id: string;
    name: string;
  };
  brand: {
    id: string;
    name: string;
  } | null;
  _count: {
    variants: number;
    images: number;
  };
}

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

interface ProductsTableProps {
  initialProducts: Product[];
  total: number;
  currentPage: number;
  pageSize: number;
  perPageOptions?: number[];
}

export function ProductsTable({
  initialProducts,
  total,
  currentPage,
  pageSize,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
}: ProductsTableProps) {
  const searchParams = useSearchParams();
  
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);
  const [prefs, setPrefs] = useState<TableViewPreferences>({
    visibleColumns: ['product', 'supplier', 'category', 'status', 'variants', 'created', 'actions'],
    density: 'comfortable',
  });
  const paramsString = useMemo(() => searchParams.toString(), [searchParams]);

  useEffect(() => {
    let isActive = true;
    const fetchProducts = async () => {
      if (typeof window === 'undefined') return;

      setIsLoading(true);
      try {
        const query = paramsString ? `?${paramsString}` : '';
        const response = await fetch(`/api/admin/products${query}`, {
          credentials: 'include',
          cache: 'no-store',
        });

        if (response.ok) {
          const data = await response.json();
          if (!isActive) {
            return;
          }
          setProducts(data.products || []);
          setTotalCount(data.total);
          setCurrentPageState(data.page);
        }
      } catch (error) {
        if (isActive) {
          console.error('Error fetching products:', error);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isActive = false;
    };
  }, [paramsString]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const isColumnVisible = (column: string) => prefs.visibleColumns.includes(column);

  function StatusBadge({ status }: { status: string }) {
    const palette: Record<string, string> = {
      DRAFT: "bg-gray-100 text-gray-700",
      PENDING_APPROVAL: "bg-amber-50 text-amber-700",
      APPROVED: "bg-emerald-50 text-emerald-700",
      REJECTED: "bg-rose-50 text-rose-700",
      ARCHIVED: "bg-slate-100 text-slate-600",
    };

    const className = palette[status] ?? "bg-gray-100 text-gray-600";

    return (
      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
        {status.replace("_", " ")}
      </span>
    );
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }

  function timeAgo(dateString: string) {
    const date = new Date(dateString);
    const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const delta = Date.now() - date.getTime();
    const hours = Math.round(delta / (1000 * 60 * 60));
    const days = Math.round(delta / (1000 * 60 * 60 * 24));

    if (Math.abs(hours) < 24) {
      return formatter.format(-hours, 'hour');
    }

    return formatter.format(-days, 'day');
  }

  return (
    <>
      <div className="flex items-center justify-end px-6 pb-4">
        <TableViewControls
          storageKey="admin-products"
          columns={[
            { id: 'product', label: 'Product' },
            { id: 'supplier', label: 'Supplier' },
            { id: 'category', label: 'Category' },
            { id: 'status', label: 'Status' },
            { id: 'variants', label: 'Variants' },
            { id: 'created', label: 'Created' },
            { id: 'actions', label: 'Actions' },
          ]}
          defaultPreferences={{
            visibleColumns: ['product', 'supplier', 'category', 'status', 'variants', 'created', 'actions'],
            density: 'comfortable',
          }}
          onChange={setPrefs}
        />
      </div>
      <div className="overflow-x-auto px-6">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800">
          <thead className="bg-gray-50 dark:bg-slate-900">
            <tr>
              {isColumnVisible('product') && <Th density={prefs.density}>Product</Th>}
              {isColumnVisible('supplier') && <Th density={prefs.density}>Supplier</Th>}
              {isColumnVisible('category') && <Th density={prefs.density}>Category</Th>}
              {isColumnVisible('status') && <Th density={prefs.density}>Status</Th>}
              {isColumnVisible('variants') && <Th density={prefs.density}>Inventory</Th>}
              {isColumnVisible('created') && <Th density={prefs.density}>Created</Th>}
              {isColumnVisible('actions') && <Th density={prefs.density}>Actions</Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-gray-500 dark:text-slate-400">
                  Loading...
                </td>
              </tr>
            ) : (
              <>
                {products.map((product) => (
                  <tr key={product.id} className="align-top">
                    {isColumnVisible('product') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {product.name}
                      </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">{product.slug}</p>
                      {product.brand?.name && (
                          <p className="text-xs text-gray-400 dark:text-slate-400">
                          {product.brand.name}
                        </p>
                      )}
                    </Td>
                    )}
                    {isColumnVisible('supplier') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {product.organization.name}
                      </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                        {product.organization.slug}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('category') && (
                      <Td density={prefs.density}>
                        <p className="text-sm text-gray-700 dark:text-slate-200">
                        {product.category.name}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('status') && (
                      <Td density={prefs.density}>
                      <StatusBadge status={product.status} />
                    </Td>
                    )}
                    {isColumnVisible('variants') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {product._count.variants}
                      </p>
                        <p className="text-xs text-gray-400 dark:text-slate-400">
                        {product._count.images} images
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('created') && (
                      <Td density={prefs.density}>
                        <p className="text-sm text-gray-600 dark:text-slate-200">
                        {formatDate(product.createdAt)}
                      </p>
                        <p className="text-xs text-gray-400 dark:text-slate-400">
                        {timeAgo(product.createdAt)}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('actions') && (
                      <Td density={prefs.density}>
                      <div className="flex gap-2">
                        <Link
                          href={`/admin/products/${product.id}`}
                            className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                        >
                          View
                        </Link>
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                            className="text-sm text-gray-600 hover:text-gray-900 dark:text-slate-300 dark:hover:text-white"
                        >
                          Edit
                        </Link>
                      </div>
                    </Td>
                    )}
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                    >
                      No products found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-gray-200 px-6 py-4 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {totalCount} result{totalCount !== 1 ? 's' : ''} total
            </p>
            <p className="text-xs text-gray-500 mt-1 dark:text-slate-400">
              Showing {skip + 1}-{Math.min(skip + pageSize, totalCount)} of {totalCount} results ({pageSize} per page)
            </p>
          </div>
          <Pagination
            currentPage={currentPageState}
            totalPages={totalPages}
            basePath="/admin/products"
            perPage={pageSize}
            perPageOptions={perPageOptions}
            totalItems={totalCount}
          />
        </div>
      </div>
    </>
  );
}

function Th({ children, density }: { children: React.ReactNode; density: TableDensity }) {
  const padding = density === 'compact' ? 'px-3 py-2' : 'px-4 py-3';
  return (
    <th
      scope="col"
      className={`${padding} text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-300`}
    >
      {children}
    </th>
  );
}

function Td({ children, density }: { children: React.ReactNode; density: TableDensity }) {
  const padding = density === 'compact' ? 'px-3 py-2.5' : 'px-4 py-4';
  return <td className={`${padding} text-sm text-gray-700 dark:text-slate-200`}>{children}</td>;
}

