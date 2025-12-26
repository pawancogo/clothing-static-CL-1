# Reusable Components

All components in this directory are designed to be **framework-agnostic** and **self-contained**. They can be easily copied to other projects and will work with just props.

## Components

### Breadcrumbs

Navigation breadcrumb component that works with any routing solution.

```tsx
import { Breadcrumbs } from './breadcrumbs';
import Link from 'next/link'; // or React Router Link, etc.

<Breadcrumbs
  items={[
    { label: 'Home', href: '/' },
    { label: 'Collections', href: '/collections' },
    { label: 'Kurta' }
  ]}
  LinkComponent={Link} // Optional: pass your Link component
/>
```

**Props:**
- `items: BreadcrumbItem[]` - Array of breadcrumb items
- `LinkComponent?: React.ComponentType` - Optional Link component (defaults to `<a>`)
- `className?: string` - Optional additional classes

---

### AddToCartButton

Button component for adding products to cart.

```tsx
import { AddToCartButton } from './add-to-cart-button';

<AddToCartButton
  product={{
    id: 'prod-1',
    slug: 'product-slug',
    name: 'Product Name',
    price: 999,
    images: ['https://...'],
    inStock: true,
    stockQuantity: 50
  }}
  onAddToCart={(item) => {
    // Custom cart handling
    console.log('Added:', item);
  }}
  storageKey="my-cart" // Optional: custom localStorage key
/>
```

**Props:**
- `product: Product` - Product object
- `onAddToCart?: (item) => void` - Optional callback (defaults to localStorage)
- `storageKey?: string` - Custom storage key (default: 'cart')
- `className?: string` - Optional additional classes

---

### Cart

Shopping cart component with sidebar/drawer.

```tsx
import { Cart } from './cart';
import Link from 'next/link';
import Image from 'next/image';

<Cart
  LinkComponent={Link}
  ImageComponent={Image}
  getProductUrl={(item) => `/products/${item.id}`}
  checkoutUrl="/checkout"
  currencySymbol="$"
  storageKey="my-cart"
/>
```

**Props:**
- `LinkComponent?: React.ComponentType` - Optional Link component
- `ImageComponent?: React.ComponentType` - Optional Image component (defaults to `<img>`)
- `getProductUrl?: (item) => string` - Function to generate product URLs
- `checkoutUrl?: string` - Checkout page URL (default: '/checkout')
- `storageKey?: string` - Custom storage key (default: 'cart')
- `currencySymbol?: string` - Currency symbol (default: '₹')
- `buttonClassName?: string` - Optional classes for cart button

---

### Pagination

Pagination component for navigating through pages.

```tsx
import { Pagination } from './pagination';
import Link from 'next/link';

<Pagination
  currentPage={1}
  totalPages={10}
  baseUrl="/collections/kurta"
  LinkComponent={Link}
  searchParams={{ sort: 'price-low' }}
  createUrl={(page) => `/collections/kurta?page=${page}`} // Optional: custom URL builder
/>
```

**Props:**
- `currentPage: number` - Current page number
- `totalPages: number` - Total number of pages
- `createUrl?: (page: number) => string` - Optional function to create URLs
- `baseUrl?: string` - Base URL (used if createUrl not provided)
- `LinkComponent?: React.ComponentType` - Optional Link component
- `searchParams?: Record<string, string>` - Query parameters
- `className?: string` - Optional additional classes
- `showPageNumbers?: boolean` - Show page numbers (default: true)

---

### CollectionFilters

Fully isolated filter component for product collections. Can be used anywhere by just passing props.

```tsx
import { CollectionFilters } from './collection-filters';

// Basic usage with button toggle
<CollectionFilters
  products={products}
  filterState={{
    sort: 'price-low',
    minPrice: '100',
    maxPrice: '500',
    tags: 'cotton,silk',
    inStock: 'true'
  }}
  onFilterUpdate={(updates) => {
    // Handle filter updates
    // updates: { sort: 'price-high' } or { minPrice: null } to remove
    console.log(updates);
  }}
  showAsButton={true}
  buttonLabel="Show Filters"
  buttonLabelOpen="Hide Filters"
/>

// Always visible (no button)
<CollectionFilters
  products={products}
  filterState={filterState}
  onFilterUpdate={handleFilterUpdate}
  showAsButton={false}
/>
```

**Props:**
- `products: Product[]` - Array of products to filter
- `filterState?: FilterState` - Current filter state object
- `onFilterUpdate: (updates: Record<string, string | null>) => void` - **Required** callback for filter updates
- `onFilterChange?: (filtered: Product[]) => void` - Optional callback when filtered products change
- `showAsButton?: boolean` - Show as toggle button (default: false)
- `buttonLabel?: string` - Button label when closed (default: 'Filters')
- `buttonLabelOpen?: string` - Button label when open (default: 'Hide Filters')
- `className?: string` - Optional container className
- `buttonClassName?: string` - Optional button className
- `currencySymbol?: string` - Currency symbol (default: '₹')

**FilterState Interface:**
```tsx
interface FilterState {
  sort?: string;        // 'name' | 'price-low' | 'price-high'
  minPrice?: string;    // Minimum price as string
  maxPrice?: string;    // Maximum price as string
  tags?: string;        // Comma-separated tags
  inStock?: string;     // 'true' or undefined
}
```

**Usage Example:**
```tsx
const [filters, setFilters] = useState<FilterState>({});

<CollectionFilters
  products={allProducts}
  filterState={filters}
  onFilterUpdate={(updates) => {
    // Merge updates with existing filters
    setFilters(prev => {
      const newFilters = { ...prev };
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null) {
          delete newFilters[key];
        } else {
          newFilters[key] = value;
        }
      });
      return newFilters;
    });
  }}
  showAsButton={true}
/>
```

---

### ProductImageCarousel

Image carousel component for product detail pages. Supports up to 5 images with thumbnail navigation.

```tsx
import { ProductImageCarousel } from './product-image-carousel';
import Image from 'next/image';

<ProductImageCarousel
  images={[
    'https://example.com/image1.jpg',
    'https://example.com/image2.jpg',
    'https://example.com/image3.jpg',
    'https://example.com/image4.jpg',
    'https://example.com/image5.jpg'
  ]}
  productName="Product Name"
  ImageComponent={Image} // Optional: Next.js Image or custom component
/>
```

**Props:**
- `images: string[]` - Array of image URLs (max 5 images, automatically limited)
- `productName: string` - Product name for alt text
- `ImageComponent?: React.ComponentType` - Optional Image component (defaults to `<img>`)
- `className?: string` - Optional container className

**Features:**
- Main image display with navigation arrows (on hover)
- Thumbnail navigation grid (5 thumbnails max)
- Image counter (e.g., "1 / 5")
- Keyboard navigation support
- Responsive design
- Automatically limits to 5 images

---

## Usage in Different Frameworks

### Next.js

```tsx
import Link from 'next/link';
import Image from 'next/image';
import { Cart } from './components/cart';

<Cart
  LinkComponent={Link}
  ImageComponent={Image}
/>
```

### React Router

```tsx
import { Link } from 'react-router-dom';
import { Cart } from './components/cart';

<Cart
  LinkComponent={Link}
  getProductUrl={(item) => `/products/${item.id}`}
/>
```

### Plain React

```tsx
import { Cart } from './components/cart';

<Cart /> // Uses default <a> and <img> tags
```

---

## Type Definitions

All components export their TypeScript interfaces, so you can:

1. Import types for type safety
2. Extend interfaces if needed
3. Use in your own components

```tsx
import type { CartItem, CartProps } from './components/cart';
import type { BreadcrumbItem } from './components/breadcrumbs';
```

---

## Styling

All components use Tailwind CSS classes. To use in a project without Tailwind:

1. Copy the component files
2. Replace Tailwind classes with your CSS framework
3. Or use Tailwind's `@apply` directive in your CSS

---

## Dependencies

Components have minimal dependencies:
- React (for hooks and JSX)
- No framework-specific dependencies
- No external libraries required

All routing, image optimization, and other features are optional and passed as props.

