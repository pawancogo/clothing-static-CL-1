'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { UserTableRow } from './UserTableRow';
import { Pagination } from './Pagination';

interface User {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  emailVerified: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  organizationUsers: Array<{
    organization: {
      id: string;
      name: string;
      slug: string;
    };
    role: {
      id: string;
      name: string;
    };
  }>;
}

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

interface UsersTableProps {
  initialUsers: User[];
  total: number;
  currentPage: number;
  pageSize: number;
  perPageOptions?: number[];
}

export function UsersTable({
  initialUsers,
  total,
  currentPage,
  pageSize,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
}: UsersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Convert initial users dates from strings to Date objects
  const convertUserDates = (users: any[]): User[] => {
    return users.map((user: any) => ({
      ...user,
      emailVerified: user.emailVerified ? new Date(user.emailVerified) : null,
      deletedAt: user.deletedAt ? new Date(user.deletedAt) : null,
      createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
    }));
  };

  const [users, setUsers] = useState<User[]>(convertUserDates(initialUsers));
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);
  const fetchRef = useRef<(() => void) | null>(null);

  // Fetch users function
  const fetchUsers = useCallback(async () => {
    if (typeof window === 'undefined') return;
    
    setIsLoading(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      
      if (response.ok) {
        const data = await response.json();
        setUsers(convertUserDates(data.users || []));
        setTotalCount(data.total);
        setCurrentPageState(data.page);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Store fetch function in ref so pagination can call it
  fetchRef.current = fetchUsers;

  // Listen for custom page change event
  useEffect(() => {
    const handlePageChange = () => {
      // Small delay to ensure URL is updated
      setTimeout(() => {
        fetchUsers();
      }, 50);
    };

    window.addEventListener('pagechange', handlePageChange);
    return () => {
      window.removeEventListener('pagechange', handlePageChange);
    };
  }, [fetchUsers]);

  // Also check URL on mount and when searchParams might change
  useEffect(() => {
    const pageFromUrl = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
    if (pageFromUrl !== currentPageState) {
      fetchUsers();
    }
  }, [searchParams, currentPageState, fetchUsers]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <>
      <div className="overflow-x-auto px-6">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <Th>User</Th>
              <Th>Status</Th>
              <Th>Verified</Th>
              <Th>Created</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : (
              <>
                {users.map((user) => (
                  <UserTableRow key={user.id} user={user} />
                ))}
                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-sm text-gray-500"
                    >
                      No users found.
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
            basePath="/admin/users"
            onPageChange={fetchUsers}
            perPage={pageSize}
            perPageOptions={perPageOptions}
            totalItems={totalCount}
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
