# UI Component Library

A collection of reusable, framework-agnostic React components designed to be easily portable across projects.

## Philosophy

All components in this library are:
- **Framework-agnostic**: Work with Next.js, React Router, plain React, or any React-based framework
- **Self-contained**: Minimal dependencies, no framework-specific code
- **Type-safe**: Full TypeScript support with exported types
- **Accessible**: Built with accessibility in mind
- **Customizable**: Accept className and other styling props

## Installation

These components are part of this project. To use them in another project:

1. Copy the `src/components/ui/` directory
2. Ensure Tailwind CSS is configured (or replace classes with your CSS framework)
3. Import components as needed

## Components

### Badge

Status badges and labels with multiple variants.

```tsx
import { Badge, StatusBadge } from '@/components/ui';

<Badge variant="success">Active</Badge>
<StatusBadge status="pending" />
```

**Props:**
- `variant`: 'default' | 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'indigo' | 'emerald' | 'amber' | 'red' | 'gray'
- `size`: 'sm' | 'md' | 'lg'
- `ring`: boolean (adds ring/border)

### DateDisplay & TimeAgo

Date formatting and relative time display.

```tsx
import { DateDisplay, TimeAgo, DateTimeDisplay } from '@/components/ui';

<DateDisplay date={new Date()} showTimeAgo />
<TimeAgo date={user.createdAt} />
<DateTimeDisplay date={order.createdAt} />
```

### Table Components

Reusable table structure components.

```tsx
import { Table, TableHeader, TableBody, TableRow, Th, Td } from '@/components/ui';

<Table>
  <TableHeader>
    <TableRow>
      <Th>Name</Th>
      <Th>Status</Th>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <Td>John Doe</Td>
      <Td>Active</Td>
    </TableRow>
  </TableBody>
</Table>
```

### Action Components

Action buttons and links with consistent styling.

```tsx
import { ActionLink, ActionButton, ActionGroup } from '@/components/ui';
import Link from 'next/link'; // or React Router Link

<ActionGroup>
  <ActionLink href="/users/123" LinkComponent={Link}>View</ActionLink>
  <ActionButton onClick={handleDelete} variant="danger">Delete</ActionButton>
</ActionGroup>
```

**Props:**
- `variant`: 'primary' | 'secondary' | 'danger'
- `LinkComponent`: Optional Link component for routing

### EmptyState

Display when no data is available.

```tsx
import { EmptyState } from '@/components/ui';

<EmptyState
  message="No users found"
  description="Try adjusting your filters"
  colSpan={5} // For table cells
/>
```

### CommonFilters

Search and filter UI component.

```tsx
import { CommonFilters } from '@/components/ui';

<CommonFilters
  total={100}
  searchValue={search}
  statusValue={status}
  onFilter={(params) => handleFilter(params)}
  onReset={() => handleReset()}
  statusOptions={[
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ]}
  showStatusFilter={true}
/>
```

**Framework-agnostic**: Accepts callbacks instead of using router directly.

### Pagination

Page navigation component.

```tsx
import { Pagination } from '@/components/ui';

<Pagination
  currentPage={1}
  totalPages={10}
  onPageChange={(page) => handlePageChange(page)}
/>
```

**Framework-agnostic**: Accepts callback instead of using router directly.

### DataTable

Complete data table solution combining filters, table, and pagination.

```tsx
import { DataTable } from '@/components/ui';

<DataTable
  data={users}
  columns={[
    {
      key: 'name',
      label: 'Name',
      render: (user) => user.name
    },
    {
      key: 'status',
      label: 'Status',
      render: (user) => <Badge>{user.status}</Badge>
    }
  ]}
  total={100}
  currentPage={1}
  totalPages={10}
  onPageChange={(page) => handlePageChange(page)}
  onFilter={(params) => handleFilter(params)}
  emptyMessage="No users found"
/>
```

## Usage in Different Frameworks

### Next.js

```tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { CommonFilters } from '@/components/ui';

export function MyComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleFilter = (params) => {
    const url = new URLSearchParams(params);
    router.push(`?${url.toString()}`);
  };

  return (
    <CommonFilters
      total={100}
      searchValue={searchParams.get('q') || ''}
      onFilter={handleFilter}
    />
  );
}
```

### React Router

```tsx
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CommonFilters } from '@/components/ui';

export function MyComponent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleFilter = (params) => {
    const url = new URLSearchParams(params);
    navigate(`?${url.toString()}`);
  };

  return (
    <CommonFilters
      total={100}
      searchValue={searchParams.get('q') || ''}
      onFilter={handleFilter}
    />
  );
}
```

### Plain React

```tsx
import { useState } from 'react';
import { CommonFilters } from '@/components/ui';

export function MyComponent() {
  const [search, setSearch] = useState('');

  const handleFilter = (params) => {
    setSearch(params.q || '');
    // Make API call or update state
  };

  return (
    <CommonFilters
      total={100}
      searchValue={search}
      onFilter={handleFilter}
    />
  );
}
```

## Styling

All components use Tailwind CSS classes. To use with a different CSS framework:

1. Replace Tailwind classes with your framework's classes
2. Or use Tailwind's `@apply` directive in your CSS
3. Or pass custom `className` props to override styles

## TypeScript

All components export their TypeScript interfaces:

```tsx
import type { BadgeProps, DataTableProps } from '@/components/ui';
```

## Contributing

When adding new components:

1. Keep them framework-agnostic
2. Export types and interfaces
3. Add JSDoc comments
4. Include usage examples
5. Update this README

## License

Part of the clothing-static project.

