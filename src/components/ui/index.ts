/**
 * UI Components Barrel Export
 * 
 * Central export point for all reusable UI components.
 * These components are framework-agnostic and can be used in any React project.
 */

// Badge components
export { Badge, StatusBadge } from './badge';
export type { BadgeProps, BadgeVariant, BadgeSize, StatusBadgeProps } from './badge';

// Date display components
export { DateDisplay, TimeAgo, DateTimeDisplay } from './date-display';
export type { DateDisplayProps, TimeAgoProps, DateTimeDisplayProps } from './date-display';

// Table components
export { Table, TableHeader, TableBody, TableRow, Th, Td, TableCell, TableHead } from './table';
export type { TableProps, TableHeaderProps, TableBodyProps, TableRowProps, ThProps, TdProps } from './table';

// Action components
export { ActionLink, ActionButton, ActionGroup } from './action-button';
export type { ActionLinkProps, ActionButtonProps, ActionGroupProps } from './action-button';

// Empty state component
export { EmptyState } from './empty-state';
export type { EmptyStateProps } from './empty-state';

// Filter components
export { CommonFilters } from './filters';
export type { CommonFiltersProps, FilterOption } from './filters';

// Pagination component
export { Pagination } from './pagination';
export type { PaginationProps } from './pagination';

// Data table component
export { DataTable } from './data-table';
export type { DataTableProps, DataTableColumn } from './data-table';

// Dialog components
export {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './dialog';

// shadcn/ui components
export { Button, buttonVariants } from './button';
export { Input } from './input';
export type { InputProps } from './input';
export { Label } from './label';
export { Textarea } from './textarea';
export type { TextareaProps } from './textarea';
export {
  Select,
  SelectContent,
  SelectField,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from './select';
export type { SelectFieldProps, SelectTriggerProps } from './select';
export { MultiSelect } from './multi-select';
export type { MultiSelectProps, MultiSelectOption } from './multi-select';

// Toast/Notification
export { Toaster } from './sonner';

