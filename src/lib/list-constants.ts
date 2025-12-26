/**
 * Unified List Constants
 * 
 * Centralized constants for list items, pagination, and effects
 * to ensure consistency across the application.
 */

/**
 * Pagination Settings
 */
export const PAGINATION = {
  ITEMS_PER_PAGE: 10,
  USE_PAGINATION_THRESHOLD: 15,
} as const;

/**
 * List Item Spacing
 */
export const LIST_SPACING = {
  CONTAINER_PADDING: 'p-6',
  ITEM_GAP: 'gap-4',
  SECTION_GAP: 'space-y-6',
} as const;

/**
 * List Item Container Classes
 */
export const LIST_CONTAINER = {
  BASE: 'bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10',
  DIVIDER: 'divide-y divide-gray-200 dark:divide-white/10',
} as const;

/**
 * Empty State Classes
 */
export const EMPTY_STATE = {
  CONTAINER: 'bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-12 text-center',
  ICON: 'mx-auto h-12 w-12 text-gray-400 dark:text-gray-500',
  TITLE: 'mt-4 text-sm font-medium text-gray-900 dark:text-white',
  DESCRIPTION: 'mt-2 text-sm text-gray-500 dark:text-gray-400',
  BUTTON: 'mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 transition-all duration-200',
} as const;

