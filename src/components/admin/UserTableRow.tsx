'use client';

import Link from 'next/link';
import { UserActions } from './UserActions';

interface UserTableRowProps {
  user: {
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
  };
}

export function UserTableRow({ user }: UserTableRowProps) {

  return (
    <tr className="align-top">
      <td className="px-4 py-4 text-sm text-gray-700">
        <Link
          href={`/admin/users/${user.id}`}
          className="text-sm font-medium text-gray-900 hover:text-indigo-600"
        >
          {user.name || 'Unnamed account'}
        </Link>
        <p className="text-xs text-muted-foreground">{user.email}</p>
      </td>
      <td className="px-4 py-4 text-sm text-gray-700">
        {user.deletedAt ? (
          <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
            Blocked
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            Active
          </span>
        )}
      </td>
      <td className="px-4 py-4 text-sm text-gray-700">
        {user.emailVerified ? (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            Verified
          </span>
        ) : (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
            Pending
          </span>
        )}
      </td>
      <td className="px-4 py-4 text-sm text-gray-700">
        <p className="text-sm text-gray-600">
          {(() => {
            // Ensure createdAt is a valid Date object
            const createdAt = user.createdAt instanceof Date 
              ? user.createdAt 
              : new Date(user.createdAt);
            
            if (isNaN(createdAt.getTime())) {
              return 'Invalid date';
            }
            
            return new Intl.DateTimeFormat('en', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }).format(createdAt);
          })()}
        </p>
        <p className="text-xs text-gray-400">
          {(() => {
            // Ensure createdAt is a valid Date object
            const createdAt = user.createdAt instanceof Date 
              ? user.createdAt 
              : new Date(user.createdAt);
            
            if (isNaN(createdAt.getTime())) {
              return '';
            }
            
            const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
            const delta = Date.now() - createdAt.getTime();
            const hours = Math.round(delta / (1000 * 60 * 60));
            const days = Math.round(delta / (1000 * 60 * 60 * 24));
            if (Math.abs(hours) < 24) {
              return formatter.format(-hours, 'hour');
            }
            return formatter.format(-days, 'day');
          })()}
        </p>
      </td>
      <td className="px-4 py-4 text-sm text-gray-700">
        <div className="flex flex-col gap-2">
          <div className="flex gap-3">
            <Link
              href={`/admin/users/${user.id}`}
              className="text-sm text-indigo-600 hover:text-indigo-500"
            >
              View
            </Link>
            <Link
              href={`/admin/users/${user.id}/edit`}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Edit
            </Link>
          </div>
          <UserActions
            userId={user.id}
            isBlocked={!!user.deletedAt}
            disabled={false}
          />
        </div>
      </td>
    </tr>
  );
}

