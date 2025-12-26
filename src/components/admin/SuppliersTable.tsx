'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from './Pagination';

interface Organization {
  id: string;
  name: string;
  slug: string;
  status: string;
  onboardingStatus: string;
  createdAt: Date;
  commissionRate?: number | null;
  users: Array<{
    user: {
      id: string;
      name: string | null;
      email: string;
    };
    role: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  _count: {
    products: number;
    orders: number;
  };
}

interface SuppliersTableProps {
  initialOrganizations: Array<Omit<Organization, 'createdAt'> & { createdAt: string | Date }>;
  total: number;
  currentPage: number;
  pageSize: number;
}

export function SuppliersTable({ initialOrganizations, total, currentPage, pageSize }: SuppliersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Convert initial organizations dates from strings to Date objects
  const convertOrgDates = (orgs: any[]): Organization[] => {
    return orgs.map((org: any) => ({
      id: org.id,
      name: org.name,
      slug: org.slug,
      status: org.status,
      onboardingStatus: org.onboardingStatus,
      createdAt: org.createdAt ? new Date(org.createdAt) : new Date(),
      commissionRate: org.commissionRate !== undefined && org.commissionRate !== null ? Number(org.commissionRate) : null,
      users: org.users || [],
      _count: org._count || { products: 0, orders: 0 },
    }));
  };
  
  const [organizations, setOrganizations] = useState<Organization[]>(convertOrgDates(initialOrganizations));
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);

  // Fetch suppliers function
  const fetchSuppliers = useCallback(async () => {
    if (typeof window === 'undefined') return;
    
    setIsLoading(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const response = await fetch(`/api/admin/suppliers?${params.toString()}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      
      if (response.ok) {
        const data = await response.json();
        // Convert commissionRate from number to number (already converted in API)
        const orgsWithDates = convertOrgDates(data.organizations || []);
        setOrganizations(orgsWithDates);
        setTotalCount(data.total);
        setCurrentPageState(data.page);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Listen for custom page change event
  useEffect(() => {
    const handlePageChange = () => {
      setTimeout(() => {
        fetchSuppliers();
      }, 50);
    };

    window.addEventListener('pagechange', handlePageChange);
    return () => {
      window.removeEventListener('pagechange', handlePageChange);
    };
  }, [fetchSuppliers]);

  // Also check URL on mount and when searchParams might change
  useEffect(() => {
    const pageFromUrl = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
    if (pageFromUrl !== currentPageState) {
      fetchSuppliers();
    }
  }, [searchParams, currentPageState, fetchSuppliers]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <>
      <div className="overflow-x-auto px-6">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <Th>Name</Th>
              <Th>Status</Th>
              <Th>Onboarding</Th>
              <Th>Owner</Th>
              <Th>Products</Th>
              <Th>Orders</Th>
              <Th>Created</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-sm text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : (
              <>
                {organizations.map((organization) => {
                  const owner = organization.users.find(
                    (user) => user.role.slug === "supplier-owner"
                  );

                  return (
                    <tr key={organization.id} className="align-top">
                      <Td>
                        <Link
                          href={`/admin/suppliers/${organization.id}`}
                          className="text-sm font-medium text-gray-900 hover:text-indigo-600"
                        >
                          {organization.name}
                        </Link>
                        <p className="text-xs text-gray-500">{organization.slug}</p>
                      </Td>
                      <Td>
                        <StatusBadge status={organization.status} />
                      </Td>
                      <Td>
                        <OnboardingBadge status={organization.onboardingStatus} />
                      </Td>
                      <Td>
                        {owner ? (
                          <>
                            <p className="text-sm text-gray-900">
                              {owner.user.name || owner.user.email}
                            </p>
                            <p className="text-xs text-gray-500">
                              {owner.user.email}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">No owner</span>
                        )}
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-900">
                          {organization._count.products}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-900">
                          {organization._count.orders}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-600">
                          {formatDate(organization.createdAt)}
                        </p>
                        <p className="text-xs text-gray-400">
                          {timeAgo(organization.createdAt)}
                        </p>
                      </Td>
                      <Td>
                        <div className="flex gap-2">
                          <Link
                            href={`/admin/suppliers/${organization.id}`}
                            className="text-sm text-indigo-600 hover:text-indigo-500"
                          >
                            View
                          </Link>
                          <Link
                            href={`/admin/suppliers/${organization.id}/edit`}
                            className="text-sm text-gray-600 hover:text-gray-900"
                          >
                            Edit
                          </Link>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
                {organizations.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-sm text-gray-500"
                    >
                      No suppliers found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">
              {totalCount} result{totalCount !== 1 ? 's' : ''} total
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Showing {skip + 1}-{Math.min(skip + pageSize, totalCount)} of {totalCount} results ({pageSize} per page)
            </p>
          </div>
          <Pagination
            currentPage={currentPageState}
            totalPages={totalPages}
            basePath="/admin/suppliers"
            onPageChange={fetchSuppliers}
          />
        </div>
      </div>
    </>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th
      scope="col"
      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
    >
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-4 text-sm text-gray-700">{children}</td>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    PENDING: {
      label: "Pending",
      className: "bg-amber-50 text-amber-700 ring-amber-600/20",
    },
    ACTIVE: {
      label: "Active",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    },
    SUSPENDED: {
      label: "Suspended",
      className: "bg-rose-50 text-rose-700 ring-rose-600/20",
    },
    REJECTED: {
      label: "Rejected",
      className: "bg-gray-100 text-gray-600 ring-gray-500/20",
    },
  };

  const badge = map[status] ?? map.PENDING;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

function OnboardingBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    PENDING: {
      label: "Awaiting review",
      className: "bg-yellow-50 text-yellow-700 ring-yellow-600/20",
    },
    APPROVED: {
      label: "Approved",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    },
    REJECTED: {
      label: "Rejected",
      className: "bg-rose-50 text-rose-700 ring-rose-600/20",
    },
  };

  const badge = map[status] ?? map.PENDING;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function timeAgo(date: Date) {
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const delta = Date.now() - date.getTime();
  const hours = Math.round(delta / (1000 * 60 * 60));
  const days = Math.round(delta / (1000 * 60 * 60 * 24));

  if (Math.abs(hours) < 24) {
    return formatter.format(-hours, "hour");
  }

  return formatter.format(-days, "day");
}

