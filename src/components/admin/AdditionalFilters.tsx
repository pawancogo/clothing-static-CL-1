'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { CustomSelect } from '@/components/custom-select';
import { SearchableSelect } from './SearchableSelect';

interface Organization {
  id: string;
  name: string;
  slug: string;
}

interface Role {
  id: string;
  name: string;
  slug: string;
}

interface AdditionalFiltersProps {
  orgFilter: string;
  roleFilter: string;
  verifiedFilter: string;
  allOrganizations: Organization[];
  allRoles: Role[];
}

export function AdditionalFilters({
  orgFilter,
  roleFilter,
  verifiedFilter,
  allOrganizations,
  allRoles,
}: AdditionalFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilter = (paramName: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(paramName, value);
    } else {
      params.delete(paramName);
    }
    params.set('page', '1');
    router.push(`/admin/users?${params.toString()}`);
  };

  // Fetch organizations from API
  const fetchOrganizations = async (search: string): Promise<Array<{ value: string; label: string }>> => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    params.set('limit', '50');
    
    const response = await fetch(`/api/admin/organizations/search?${params.toString()}`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.options || [];
  };

  // Fetch roles from API
  const fetchRoles = async (search: string): Promise<Array<{ value: string; label: string }>> => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    params.set('limit', '50');
    
    const response = await fetch(`/api/admin/roles/search?${params.toString()}`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.options || [];
  };

  const orgInitialOptions = allOrganizations.map(org => ({
    value: org.id,
    label: org.name,
  }));

  const roleInitialOptions = allRoles.map(role => ({
    value: role.id,
    label: role.name,
  }));

  return (
    <div className="grid grid-cols-1 gap-4 mt-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="relative max-w-xs">
        <label htmlFor="verified-filter" className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
          Email Verified
        </label>
        <div className="relative">
          <CustomSelect
            options={[
              { value: '', label: 'All' },
              { value: 'true', label: 'Verified' },
              { value: 'false', label: 'Not Verified' },
            ]}
            value={verifiedFilter}
            onChange={(value) => updateFilter('verified', value)}
            placeholder="All"
          />
        </div>
      </div>

      <div className="max-w-xs">
        <SearchableSelect
          label="Organization"
          id="org-filter"
          value={orgFilter}
          onChange={(value) => updateFilter('org', value)}
          fetchOptions={fetchOrganizations}
          initialOptions={orgInitialOptions}
          placeholder="All organizations"
          onClear={() => updateFilter('org', '')}
        />
      </div>

      <div className="max-w-xs">
        <SearchableSelect
          label="Role"
          id="role-filter"
          value={roleFilter}
          onChange={(value) => updateFilter('role', value)}
          fetchOptions={fetchRoles}
          initialOptions={roleInitialOptions}
          placeholder="All roles"
          onClear={() => updateFilter('role', '')}
        />
      </div>
    </div>
  );
}

