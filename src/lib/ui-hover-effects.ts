/**
 * Unified Hover Effects System
 * 
 * This file defines consistent hover effects for different UI categories
 * to ensure a uniform experience throughout the application.
 */

/**
 * Navigation Items (Category buttons, Header buttons, Menu items)
 * Light, subtle background change with text color shift
 */
export const NAV_HOVER = {
  base: 'text-gray-700 dark:text-gray-300',
  hover: 'hover:text-gray-900 dark:hover:text-white hover:bg-gray-50/80 dark:hover:bg-white/15',
  active: 'text-gray-900 dark:text-white bg-gray-50/80 dark:bg-white/15',
  transition: 'transition-all duration-200',
};

/**
 * Card/Product Items (Product cards, Category boxes)
 * Slightly more pronounced hover with border/shadow effects
 */
export const CARD_HOVER = {
  base: 'bg-white dark:bg-white/5 border border-gray-100 dark:border-white/70',
  hover: 'hover:bg-gray-50/80 dark:hover:bg-white/10 hover:border-blue-200 dark:hover:border-white hover:shadow-md dark:hover:shadow-lg',
  transition: 'transition-all duration-200',
};

/**
 * List Items (Cart items, Orders, Returns, Support Tickets, etc.)
 * Simple, clean hover effect with background change, image ring, and text color transition
 */
export const LIST_ITEM_HOVER = {
  // Main container classes - simple background hover
  container: 'group p-4 md:p-6 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors',
  // Text elements that change color on hover
  textHover: 'text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors',
  // Image container with ring effect (no scale)
  imageContainer: 'ring-2 ring-transparent group-hover:ring-purple-300 dark:group-hover:ring-purple-500 transition-all',
  // Image classes (no scale effect)
  image: 'object-cover',
  // Badge scale animation
  badgeScale: 'transition-all duration-300 group-hover:scale-105',
  // Legacy simple hover (for dropdowns, simple lists)
  simple: 'hover:bg-gray-50/80 dark:hover:bg-white/10',
  simpleWithText: 'hover:bg-gray-50/80 dark:hover:bg-white/10 hover:text-purple-600 dark:hover:text-purple-400',
  transition: 'transition-all duration-300',
};

/**
 * Interactive Buttons (Primary, Secondary, Ghost)
 * Different intensities based on button type
 */
export const BUTTON_HOVER = {
  primary: 'bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 text-white',
  secondary: 'border border-gray-300 dark:border-white/20 hover:bg-gray-100 dark:hover:bg-white/10 text-gray-900 dark:text-white',
  ghost: 'hover:bg-gray-50/80 dark:hover:bg-white/15 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white',
  transition: 'transition-all duration-200',
};

/**
 * Links (Text links, Navigation links)
 * Color change with optional underline
 */
export const LINK_HOVER = {
  base: 'text-gray-700 dark:text-gray-300',
  hover: 'hover:text-blue-700 dark:hover:text-blue-400',
  hoverWithUnderline: 'hover:text-blue-700 dark:hover:text-blue-400 hover:underline',
  transition: 'transition-colors duration-200',
};

/**
 * Image/Media Hover Effects
 * Ring effect for interactive images
 */
export const IMAGE_HOVER = {
  base: 'transition-all duration-200',
  hover: 'group-hover:ring-2 group-hover:ring-blue-500 dark:group-hover:ring-blue-400',
  scale: 'group-hover:scale-105',
};

/**
 * Helper function to combine hover classes
 */
export function getNavHoverClasses(isActive = false) {
  return `${NAV_HOVER.base} ${isActive ? NAV_HOVER.active : NAV_HOVER.hover} ${NAV_HOVER.transition}`;
}

export function getCardHoverClasses() {
  return `${CARD_HOVER.base} ${CARD_HOVER.hover} ${CARD_HOVER.transition}`;
}

export function getListItemHoverClasses(withTextChange = false) {
  const hover = withTextChange ? LIST_ITEM_HOVER.simpleWithText : LIST_ITEM_HOVER.simple;
  return `${LIST_ITEM_HOVER.transition} ${hover}`;
}

/**
 * Get the complete list item hover classes for main list items (orders, returns, cart, etc.)
 * Returns an object with all the necessary class strings
 * Uses the simple, clean hover effect: background change, image ring, and text color transition
 */
export function getUnifiedListItemHover() {
  return {
    container: LIST_ITEM_HOVER.container,
    textHover: LIST_ITEM_HOVER.textHover,
    imageContainer: LIST_ITEM_HOVER.imageContainer,
    image: LIST_ITEM_HOVER.image,
    badgeScale: LIST_ITEM_HOVER.badgeScale,
  };
}

export function getLinkHoverClasses(withUnderline = false) {
  const hover = withUnderline ? LINK_HOVER.hoverWithUnderline : LINK_HOVER.hover;
  return `${LINK_HOVER.base} ${hover} ${LINK_HOVER.transition}`;
}

