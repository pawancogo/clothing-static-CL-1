'use client';

import { useState } from 'react';
import {
  BookOpen,
  Code,
  Database,
  FileText,
  ChevronRight,
  ChevronDown,
  Globe,
  Shield,
  Package,
  ShoppingCart,
  Users,
  Settings,
  ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ApiEndpoint {
  method: string;
  path: string;
  description: string;
  auth?: string;
  queryParams?: { name: string; type: string; required: boolean; description: string }[];
  requestBody?: { fields: { name: string; type: string; required: boolean; description: string }[] };
  response: { status: number; body: string };
  example?: { request?: string; response?: string };
}

const API_ENDPOINTS: Record<string, ApiEndpoint[]> = {
  'Products': [
    {
      method: 'GET',
      path: '/api/products',
      description: 'Product listing with faceted search, filtering, pagination, and sorting',
      queryParams: [
        { name: 'q', type: 'string', required: false, description: 'Search query string' },
        { name: 'category', type: 'string', required: false, description: 'Category slug or ID' },
        { name: 'filters', type: 'JSON string', required: false, description: 'JSON object with filters (e.g., {"color": ["Blue"], "price_min": 500})' },
        { name: 'page', type: 'number', required: false, description: 'Page number (default: 1)' },
        { name: 'limit', type: 'number', required: false, description: 'Items per page (default: 20, max: 100)' },
        { name: 'sort', type: 'string', required: false, description: 'Sort field and direction (e.g., "price_asc", "rating_desc")' },
        { name: 'facets', type: 'string', required: false, description: 'Comma-separated list of facets to return counts for' },
      ],
      response: { status: 200, body: '{ products: Product[], total: number, facets: {...}, page: number, limit: number }' },
      example: {
        request: 'GET /api/products?q=shirt&category=men&filters={"color":["Blue"],"price_min":500}&page=1&limit=20&sort=price_asc',
        response: JSON.stringify({
          products: [{
            id: 'uuid',
            name: 'Blue Cotton Shirt',
            slug: 'blue-cotton-shirt',
            minPrice: '599.00',
            maxPrice: '899.00',
            rating: '4.5',
            reviewCount: 120,
            organization: { name: 'Supplier Name' },
            images: [{ url: 'https://...', isPrimary: true }],
          }],
          total: 45,
          page: 1,
          limit: 20,
          facets: { color: { Blue: 12, Red: 8 }, price: { ranges: [] } },
        }, null, 2),
      },
    },
    {
      method: 'GET',
      path: '/api/products/[id]',
      description: 'Get full product detail with all variants, images, attributes, reviews, etc.',
      response: { status: 200, body: 'Product object with all relations' },
    },
    {
      method: 'POST',
      path: '/api/products/create',
      description: 'Create a new product (supplier only)',
      auth: 'Bearer token (supplier role required)',
      requestBody: {
        fields: [
          { name: 'name', type: 'string', required: true, description: 'Product name' },
          { name: 'description', type: 'string', required: false, description: 'Product description' },
          { name: 'categoryId', type: 'string', required: true, description: 'Category ID' },
          { name: 'organizationId', type: 'string', required: true, description: 'Supplier organization ID' },
        ],
      },
      response: { status: 201, body: 'Created product object' },
    },
  ],
  'Admin APIs': [
    {
      method: 'GET',
      path: '/api/admin/products',
      description: 'List all products with admin filters',
      auth: 'Bearer token (admin role required)',
      queryParams: [
        { name: 'q', type: 'string', required: false, description: 'Search query' },
        { name: 'status', type: 'string', required: false, description: 'Product status filter' },
        { name: 'org', type: 'string', required: false, description: 'Organization ID filter' },
        { name: 'page', type: 'number', required: false, description: 'Page number' },
        { name: 'showAll', type: 'boolean', required: false, description: 'Show all products (no pagination)' },
      ],
      response: { status: 200, body: '{ products: Product[], total: number, page: number }' },
    },
    {
      method: 'GET',
      path: '/api/admin/users',
      description: 'List all users with admin filters',
      auth: 'Bearer token (admin role required)',
      queryParams: [
        { name: 'q', type: 'string', required: false, description: 'Search query' },
        { name: 'role', type: 'string', required: false, description: 'Filter by role' },
        { name: 'page', type: 'number', required: false, description: 'Page number' },
      ],
      response: { status: 200, body: '{ users: User[], total: number }' },
    },
    {
      method: 'GET',
      path: '/api/admin/orders',
      description: 'List all orders with admin filters',
      auth: 'Bearer token (admin role required)',
      queryParams: [
        { name: 'status', type: 'string', required: false, description: 'Order status filter' },
        { name: 'org', type: 'string', required: false, description: 'Organization ID filter' },
        { name: 'page', type: 'number', required: false, description: 'Page number' },
      ],
      response: { status: 200, body: '{ orders: Order[], total: number }' },
    },
    {
      method: 'GET',
      path: '/api/admin/suppliers',
      description: 'List all supplier organizations',
      auth: 'Bearer token (admin role required)',
      response: { status: 200, body: '{ suppliers: Organization[], total: number }' },
    },
    {
      method: 'POST',
      path: '/api/admin/suppliers/[id]/approve',
      description: 'Approve a supplier organization',
      auth: 'Bearer token (admin role required)',
      response: { status: 200, body: '{ message: string, organization: Organization }' },
    },
    {
      method: 'POST',
      path: '/api/admin/suppliers/[id]/reject',
      description: 'Reject a supplier organization',
      auth: 'Bearer token (admin role required)',
      requestBody: {
        fields: [
          { name: 'reason', type: 'string', required: false, description: 'Rejection reason' },
        ],
      },
      response: { status: 200, body: '{ message: string }' },
    },
  ],
  'Authentication': [
    {
      method: 'POST',
      path: '/api/auth/register',
      description: 'Register a new user account',
      requestBody: {
        fields: [
          { name: 'email', type: 'string', required: true, description: 'User email' },
          { name: 'password', type: 'string', required: true, description: 'User password' },
          { name: 'name', type: 'string', required: false, description: 'User name' },
        ],
      },
      response: { status: 201, body: '{ user: User, token: string }' },
    },
    {
      method: 'POST',
      path: '/api/auth/login',
      description: 'Login and get authentication token',
      requestBody: {
        fields: [
          { name: 'email', type: 'string', required: true, description: 'User email' },
          { name: 'password', type: 'string', required: true, description: 'User password' },
        ],
      },
      response: { status: 200, body: '{ user: User, token: string }' },
    },
    {
      method: 'POST',
      path: '/api/auth/logout',
      description: 'Logout and invalidate session',
      auth: 'Bearer token',
      response: { status: 200, body: '{ message: string }' },
    },
    {
      method: 'GET',
      path: '/api/auth/session',
      description: 'Get current user session',
      auth: 'Bearer token',
      response: { status: 200, body: '{ user: User }' },
    },
  ],
  'Customer APIs': [
    {
      method: 'GET',
      path: '/api/customer/cart',
      description: 'Get customer cart items',
      auth: 'Bearer token',
      response: { status: 200, body: '{ items: CartItem[] }' },
    },
    {
      method: 'POST',
      path: '/api/customer/cart',
      description: 'Add item to cart',
      auth: 'Bearer token',
      requestBody: {
        fields: [
          { name: 'variantId', type: 'string', required: true, description: 'Product variant ID' },
          { name: 'quantity', type: 'number', required: true, description: 'Quantity to add' },
        ],
      },
      response: { status: 201, body: '{ item: CartItem }' },
    },
    {
      method: 'GET',
      path: '/api/customer/orders',
      description: 'Get customer orders',
      auth: 'Bearer token',
      queryParams: [
        { name: 'status', type: 'string', required: false, description: 'Filter by order status' },
      ],
      response: { status: 200, body: '{ orders: Order[] }' },
    },
    {
      method: 'GET',
      path: '/api/customer/addresses',
      description: 'Get customer shipping addresses',
      auth: 'Bearer token',
      response: { status: 200, body: '{ addresses: ShippingAddress[] }' },
    },
  ],
  'Supplier APIs': [
    {
      method: 'GET',
      path: '/api/supplier/products',
      description: 'Get supplier products',
      auth: 'Bearer token (supplier role required)',
      queryParams: [
        { name: 'status', type: 'string', required: false, description: 'Product status filter' },
        { name: 'page', type: 'number', required: false, description: 'Page number' },
      ],
      response: { status: 200, body: '{ products: Product[], total: number }' },
    },
    {
      method: 'POST',
      path: '/api/supplier/products',
      description: 'Create a new product',
      auth: 'Bearer token (supplier role required)',
      requestBody: {
        fields: [
          { name: 'name', type: 'string', required: true, description: 'Product name' },
          { name: 'categoryId', type: 'string', required: true, description: 'Category ID' },
          { name: 'description', type: 'string', required: false, description: 'Product description' },
        ],
      },
      response: { status: 201, body: '{ product: Product }' },
    },
    {
      method: 'GET',
      path: '/api/supplier/orders',
      description: 'Get supplier orders',
      auth: 'Bearer token (supplier role required)',
      response: { status: 200, body: '{ orders: Order[] }' },
    },
  ],
};

const SCHEMA_SECTIONS = [
  {
    title: 'Authentication & RBAC',
    models: [
      {
        name: 'User',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'email', type: 'String (unique)', description: 'User email address' },
          { name: 'name', type: 'String?', description: 'User full name' },
          { name: 'passwordHash', type: 'String?', description: 'Hashed password (nullable for OAuth)' },
          { name: 'emailVerified', type: 'DateTime?', description: 'Email verification timestamp' },
          { name: 'image', type: 'String?', description: 'Profile image URL' },
          { name: 'phone', type: 'String?', description: 'Phone number' },
          { name: 'createdAt', type: 'DateTime', description: 'Account creation time' },
          { name: 'updatedAt', type: 'DateTime', description: 'Last update time' },
          { name: 'deletedAt', type: 'DateTime?', description: 'Soft delete timestamp' },
        ],
        relations: ['OrganizationUser[]', 'Order[]', 'ShippingAddress[]', 'WishlistItem[]', 'CartItem[]', 'Return[]', 'SupportTicket[]', 'Review[]'],
        indexes: ['email', 'deletedAt', 'emailVerified'],
        description: 'Core user account model. Supports soft deletes and email verification.',
      },
      {
        name: 'Organization',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'name', type: 'String', description: 'Organization name' },
          { name: 'slug', type: 'String (unique)', description: 'URL-friendly identifier' },
          { name: 'status', type: 'OrgStatus', description: 'PENDING, ACTIVE, SUSPENDED, REJECTED' },
          { name: 'onboardingStatus', type: 'OnboardingStatus', description: 'PENDING, APPROVED, REJECTED' },
          { name: 'commissionRate', type: 'Decimal', description: 'Default commission rate (e.g., 0.10 = 10%)' },
          { name: 'leadTimeDays', type: 'Int?', description: 'Default lead time for orders' },
          { name: 'gstNumber', type: 'String?', description: 'GST registration number' },
        ],
        relations: ['OrganizationUser[]', 'Product[]', 'Order[]', 'SupplierPayout[]'],
        indexes: ['status', 'slug', 'deletedAt'],
        description: 'Supplier organization model. Tracks onboarding, status, and commission settings.',
      },
      {
        name: 'Role',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'name', type: 'String (unique)', description: 'Role display name' },
          { name: 'slug', type: 'String (unique)', description: 'Role identifier' },
          { name: 'isSystem', type: 'Boolean', description: 'System roles cannot be deleted' },
        ],
        relations: ['RolePermission[]', 'OrganizationUser[]'],
        indexes: ['slug'],
        description: 'Role-based access control. Links to permissions via RolePermission.',
      },
      {
        name: 'Permission',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'resource', type: 'String', description: 'Resource type (e.g., "product", "order")' },
          { name: 'action', type: 'String', description: 'Action (e.g., "create", "read", "update", "delete")' },
        ],
        relations: ['RolePermission[]'],
        indexes: ['resource', 'unique(resource, action)'],
        description: 'Granular permissions for RBAC. Combined with roles via RolePermission.',
      },
    ],
    description: 'User management, authentication, role-based access control, and organization structure.',
  },
  {
    title: 'Catalog',
    models: [
      {
        name: 'ProductType',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'key', type: 'String (unique)', description: 'Unique identifier (e.g., "clothing", "electronics")' },
          { name: 'name', type: 'String', description: 'Display name (e.g., "Clothing", "Electronics")' },
          { name: 'description', type: 'String?', description: 'Product type description' },
          { name: 'isActive', type: 'Boolean', description: 'Whether product type is active' },
          { name: 'metadata', type: 'Json?', description: 'Additional configuration per product type' },
        ],
        relations: ['Category[]', 'AttributeDefinition[]', 'Product[]'],
        indexes: ['key (unique)', 'isActive'],
        description: 'Product type classification (e.g., clothing, electronics, furniture). Categories and attributes are linked to product types.',
      },
      {
        name: 'Product',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'organizationId', type: 'String', description: 'Supplier organization' },
          { name: 'categoryId', type: 'String', description: 'Product category' },
          { name: 'productTypeId', type: 'String?', description: 'Linked product type' },
          { name: 'name', type: 'String', description: 'Product name' },
          { name: 'slug', type: 'String', description: 'URL-friendly identifier' },
          { name: 'status', type: 'ProductStatus', description: 'DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, ARCHIVED' },
          { name: 'minPrice', type: 'Decimal(10,2)', description: 'Minimum variant price' },
          { name: 'maxPrice', type: 'Decimal(10,2)', description: 'Maximum variant price' },
          { name: 'rating', type: 'Decimal(3,2)?', description: 'Average rating (0.00-5.00)' },
          { name: 'reviewCount', type: 'Int', description: 'Number of reviews' },
          { name: 'attributesJson', type: 'Json?', description: 'Flexible JSON attributes (legacy)' },
          { name: 'searchVector', type: 'tsvector?', description: 'Full-text search vector' },
        ],
        relations: ['Organization', 'Category', 'ProductType?', 'Brand?', 'ProductVariant[]', 'ProductImage[]', 'ProductAttribute[]', 'OrderItem[]', 'Review[]', 'SupplierProduct[]'],
        indexes: ['unique(organizationId, slug)', 'organizationId, categoryId, status', 'categoryId', 'productTypeId', 'status', 'isActive', 'slug', 'minPrice, maxPrice'],
        description: 'Main product model. Links to variants, attributes, images, and reviews. Supports approval workflow.',
      },
      {
        name: 'ProductVariant',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'productId', type: 'String', description: 'Parent product' },
          { name: 'sku', type: 'String (unique)', description: 'Unique SKU across platform' },
          { name: 'price', type: 'Decimal(10,2)', description: 'Selling price' },
          { name: 'basePrice', type: 'Decimal(10,2)?', description: 'Price before discounts' },
          { name: 'costPrice', type: 'Decimal(10,2)?', description: 'Cost price for margin calculation' },
          { name: 'comparePrice', type: 'Decimal(10,2)?', description: 'MRP/comparison price' },
          { name: 'stockQuantity', type: 'Int', description: 'Available stock' },
          { name: 'reservedQuantity', type: 'Int', description: 'Reserved in carts/orders' },
          { name: 'attributes', type: 'Json?', description: 'JSONB variant attributes (legacy)' },
        ],
        relations: ['Product', 'VariantImage[]', 'VariantAttribute[]', 'OrderItem[]', 'CartItem[]', 'Inventory[]', 'SupplierProduct[]', 'PriceHistory[]', 'Review[]'],
        indexes: ['productId', 'sku (unique)', 'isActive', 'price', 'stockQuantity'],
        description: 'Product variant (size, color, etc.). Each variant has its own SKU, price, and inventory. Supports cost price tracking and price history.',
      },
      {
        name: 'AttributeDefinition',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'key', type: 'String (unique)', description: 'Attribute key (e.g., "color", "size")' },
          { name: 'name', type: 'String', description: 'Display name (e.g., "Color", "Size")' },
          { name: 'type', type: 'AttributeType', description: 'TEXT, NUMBER, BOOLEAN, SELECT' },
          { name: 'scope', type: 'AttributeScope', description: 'PRODUCT or VARIANT level' },
          { name: 'productTypeId', type: 'String?', description: 'Linked product type' },
          { name: 'widgetType', type: 'String?', description: 'UI widget type (text, select, multiselect, color_picker, etc.)' },
          { name: 'isMultiValued', type: 'Boolean', description: 'Can have multiple values' },
          { name: 'isVariant', type: 'Boolean', description: 'Variant-level (size, color) vs product-level (material)' },
          { name: 'isFilterable', type: 'Boolean', description: 'Can be used in filters' },
          { name: 'isSearchable', type: 'Boolean', description: 'Can be searched' },
        ],
        relations: ['ProductType?', 'ProductAttribute[]', 'VariantAttribute[]', 'AttributeValue[]', 'CategoryAttributeDefinition[]'],
        indexes: ['key (unique)', 'scope', 'productTypeId', 'isFilterable'],
        description: 'Defines all possible attributes. Links to predefined values (AttributeValue) and category mappings. Attributes are scoped to product types.',
      },
      {
        name: 'AttributeValue',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'attributeDefinitionId', type: 'String', description: 'Attribute definition reference' },
          { name: 'value', type: 'String', description: 'Actual value (e.g., "Red", "Large", "Cotton")' },
          { name: 'displayName', type: 'String?', description: 'Optional display name' },
          { name: 'order', type: 'Int', description: 'Display order' },
          { name: 'isActive', type: 'Boolean', description: 'Whether value is active' },
        ],
        relations: ['AttributeDefinition'],
        indexes: ['unique(attributeDefinitionId, value)', 'attributeDefinitionId', 'isActive'],
        description: 'Predefined values for SELECT-type attributes. Enables dropdowns and prevents typos.',
      },
      {
        name: 'ProductAttribute',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'productId', type: 'String', description: 'Product reference' },
          { name: 'attributeDefinitionId', type: 'String', description: 'Attribute definition' },
          { name: 'value', type: 'String', description: 'Actual attribute value' },
        ],
        relations: ['Product', 'AttributeDefinition'],
        indexes: ['unique(productId, attributeDefinitionId, value)', 'attributeDefinitionId, value (for filtering)', 'value (for search)'],
        description: 'Product-level attributes (e.g., material, pattern). Normalized for efficient filtering.',
      },
      {
        name: 'VariantAttribute',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'variantId', type: 'String', description: 'Variant reference' },
          { name: 'attributeDefinitionId', type: 'String', description: 'Attribute definition' },
          { name: 'value', type: 'String', description: 'Actual attribute value' },
        ],
        relations: ['ProductVariant', 'AttributeDefinition'],
        indexes: ['unique(variantId, attributeDefinitionId, value)', 'attributeDefinitionId, value (for filtering)'],
        description: 'Variant-level attributes (e.g., size, color). Normalized for efficient filtering.',
      },
      {
        name: 'Category',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'name', type: 'String', description: 'Category name' },
          { name: 'slug', type: 'String (unique)', description: 'URL-friendly identifier' },
          { name: 'parentId', type: 'String?', description: 'Parent category (hierarchical)' },
          { name: 'productTypeId', type: 'String?', description: 'Linked product type' },
          { name: 'order', type: 'Int', description: 'Display order' },
        ],
        relations: ['Category? (parent)', 'Category[] (children)', 'ProductType?', 'Product[]', 'CategoryAttributeDefinition[]'],
        indexes: ['slug (unique)', 'parentId', 'productTypeId', 'isActive'],
        description: 'Product categories with hierarchical support. Links to product types and attribute definitions.',
      },
      {
        name: 'Image',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'targetType', type: 'String', description: 'Target type: "product" or "variant"' },
          { name: 'targetId', type: 'String', description: 'Product ID or variant ID' },
          { name: 's3Key', type: 'String', description: 'Canonical S3 key' },
          { name: 'url', type: 'String?', description: 'CDN URL (computed)' },
          { name: 'is360View', type: 'Boolean', description: 'Whether this is a 360° view frame' },
          { name: 'group360Id', type: 'String?', description: 'Groups ordered frames for 360° view' },
          { name: 'video360Url', type: 'String?', description: 'Alternative: single 360° video URL' },
          { name: 'previewVideoUrl', type: 'String?', description: 'Preview video URL' },
          { name: 'attributeTags', type: 'Json?', description: 'Attribute mapping (e.g., {"color": ["Blue"]})' },
        ],
        relations: [],
        indexes: ['targetType, targetId', 'group360Id', 'targetType, targetId, isPrimary'],
        description: 'Unified images table for products and variants. Supports 360° views, preview videos, and attribute-based image mapping.',
      },
      {
        name: 'Inventory',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'variantId', type: 'String', description: 'Product variant' },
          { name: 'locationId', type: 'String', description: 'Warehouse/location identifier' },
          { name: 'locationName', type: 'String?', description: 'Denormalized location name' },
          { name: 'quantity', type: 'Int', description: 'Total quantity' },
          { name: 'reservedQuantity', type: 'Int', description: 'Reserved quantity' },
          { name: 'availableQuantity', type: 'Int', description: 'Computed: quantity - reservedQuantity' },
          { name: 'reorderPoint', type: 'Int', description: 'Reorder threshold' },
          { name: 'reorderQuantity', type: 'Int', description: 'Reorder quantity' },
        ],
        relations: ['ProductVariant', 'InventoryReservation[]'],
        indexes: ['unique(variantId, locationId)', 'variantId', 'locationId', 'variantId, availableQuantity'],
        description: 'Per-SKU per-location inventory tracking. Supports multi-location warehouses with reorder points.',
      },
      {
        name: 'SupplierProduct',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'supplierId', type: 'String', description: 'Supplier organization' },
          { name: 'productId', type: 'String', description: 'Product reference' },
          { name: 'variantId', type: 'String?', description: 'Optional variant-specific supplier' },
          { name: 'costPrice', type: 'Decimal(10,2)', description: 'Cost price from supplier' },
          { name: 'leadTimeDays', type: 'Int', description: 'Lead time in days' },
          { name: 'minOrderQuantity', type: 'Int', description: 'Minimum order quantity' },
        ],
        relations: ['Organization (supplier)', 'Product', 'ProductVariant?'],
        indexes: ['unique(supplierId, productId, variantId)', 'supplierId, isActive', 'productId', 'variantId'],
        description: 'Supplier-product mapping with cost prices and lead times. Supports variant-level supplier assignments.',
      },
      {
        name: 'Discount',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'code', type: 'String? (unique)', description: 'Optional coupon code' },
          { name: 'name', type: 'String', description: 'Discount name' },
          { name: 'discountType', type: 'String', description: 'percentage, fixed, tiered' },
          { name: 'discountValue', type: 'Decimal(10,2)', description: 'Discount amount or percentage' },
          { name: 'scopeType', type: 'String', description: 'global, product, variant, category, supplier' },
          { name: 'scopeId', type: 'String?', description: 'Product/variant/category/supplier ID' },
          { name: 'startsAt', type: 'DateTime?', description: 'Discount start time' },
          { name: 'endsAt', type: 'DateTime?', description: 'Discount end time' },
          { name: 'minOrderValue', type: 'Decimal(10,2)?', description: 'Minimum order value' },
          { name: 'maxUses', type: 'Int?', description: 'Maximum total uses' },
          { name: 'maxUsesPerUser', type: 'Int', description: 'Maximum uses per user' },
        ],
        relations: ['DiscountUsage[]'],
        indexes: ['code (unique)', 'scopeType, scopeId', 'isActive, startsAt, endsAt'],
        description: 'Discounts and promotions with flexible scoping. Supports percentage, fixed amount, and tiered discounts.',
      },
      {
        name: 'PriceHistory',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'variantId', type: 'String', description: 'Product variant' },
          { name: 'price', type: 'Decimal(10,2)', description: 'Price at this point' },
          { name: 'comparePrice', type: 'Decimal(10,2)?', description: 'Compare price at this point' },
          { name: 'currency', type: 'String', description: 'Currency code' },
          { name: 'reason', type: 'String?', description: 'Reason for change (manual, discount, promotion, cost_change)' },
          { name: 'changedBy', type: 'String?', description: 'User ID who made the change' },
          { name: 'changedAt', type: 'DateTime', description: 'When price changed' },
        ],
        relations: ['ProductVariant'],
        indexes: ['variantId, changedAt (desc)', 'changedAt (desc)'],
        description: 'Price change history for variants. Tracks all price changes with reason and timestamp.',
      },
    ],
    description: 'Product catalog with variants, categories, attributes, and images. Supports flexible attribute system for filtering and search. Includes product types, unified images, inventory, supplier products, discounts, and price history.',
  },
  {
    title: 'Orders',
    models: [
      {
        name: 'Order',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'orderNumber', type: 'String (unique)', description: 'Human-readable order number' },
          { name: 'userId', type: 'String', description: 'Customer user' },
          { name: 'organizationId', type: 'String', description: 'Supplier organization' },
          { name: 'status', type: 'OrderStatus', description: 'PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED' },
          { name: 'paymentStatus', type: 'PaymentStatus', description: 'PENDING, PAID, FAILED, REFUNDED' },
          { name: 'fulfillmentStatus', type: 'FulfillmentStatus', description: 'PENDING, PROCESSING, SHIPPED, DELIVERED' },
          { name: 'subtotal', type: 'Decimal(10,2)', description: 'Items subtotal' },
          { name: 'tax', type: 'Decimal(10,2)', description: 'Tax amount' },
          { name: 'shipping', type: 'Decimal(10,2)', description: 'Shipping charges' },
          { name: 'discount', type: 'Decimal(10,2)', description: 'Discount amount' },
          { name: 'total', type: 'Decimal(10,2)', description: 'Final total' },
          { name: 'shippedAt', type: 'DateTime?', description: 'Shipping timestamp' },
          { name: 'deliveredAt', type: 'DateTime?', description: 'Delivery timestamp' },
        ],
        relations: ['User', 'Organization', 'OrderItem[]', 'Payment[]', 'ShippingAddress?', 'DeliveryLog[]', 'Return[]'],
        indexes: ['userId', 'organizationId', 'orderNumber (unique)', 'status', 'paymentStatus', 'userId, status'],
        description: 'Order model with status tracking. Links to items, payments, shipping, and returns.',
      },
      {
        name: 'OrderItem',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'orderId', type: 'String', description: 'Parent order' },
          { name: 'productId', type: 'String', description: 'Product reference' },
          { name: 'variantId', type: 'String', description: 'Variant reference' },
          { name: 'quantity', type: 'Int', description: 'Quantity ordered' },
          { name: 'price', type: 'Decimal(10,2)', description: 'Price at time of order' },
          { name: 'total', type: 'Decimal(10,2)', description: 'Line total (quantity × price)' },
        ],
        relations: ['Order', 'Product', 'ProductVariant', 'ReturnItem[]'],
        indexes: ['orderId', 'productId', 'variantId'],
        description: 'Individual order line items. Prices are stored at order time for historical accuracy.',
      },
      {
        name: 'Payment',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'orderId', type: 'String', description: 'Order reference' },
          { name: 'amount', type: 'Decimal(10,2)', description: 'Payment amount' },
          { name: 'method', type: 'PaymentMethod', description: 'CASH_ON_DELIVERY, CREDIT_CARD, UPI, etc.' },
          { name: 'status', type: 'PaymentStatus', description: 'PENDING, PAID, FAILED, REFUNDED' },
          { name: 'transactionId', type: 'String?', description: 'External gateway transaction ID' },
          { name: 'paymentGateway', type: 'String?', description: 'Gateway name (e.g., "razorpay")' },
        ],
        relations: ['Order'],
        indexes: ['orderId', 'transactionId', 'status'],
        description: 'Payment records with gateway integration. Supports multiple payment methods.',
      },
    ],
    description: 'Order management system with payments, shipping, and delivery tracking.',
  },
  {
    title: 'Returns',
    models: [
      {
        name: 'Return',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'returnNumber', type: 'String (unique)', description: 'Human-readable return number' },
          { name: 'orderId', type: 'String', description: 'Original order' },
          { name: 'status', type: 'ReturnStatus', description: 'PENDING, APPROVED, REJECTED, PICKED_UP, REFUNDED, etc.' },
          { name: 'refundAmount', type: 'Decimal(10,2)?', description: 'Refund amount' },
          { name: 'refundStatus', type: 'RefundStatus', description: 'PENDING, PROCESSING, COMPLETED, FAILED' },
          { name: 'reason', type: 'String (Text)', description: 'Return reason' },
        ],
        relations: ['Order', 'User', 'Organization', 'ReturnItem[]', 'ReturnImage[]', 'ReturnStatusLog[]'],
        indexes: ['orderId', 'userId', 'organizationId', 'status', 'returnNumber (unique)'],
        description: 'Return request with approval workflow. Tracks refund status and pickup/delivery.',
      },
      {
        name: 'ReturnItem',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'returnId', type: 'String', description: 'Parent return' },
          { name: 'orderItemId', type: 'String', description: 'Original order item' },
          { name: 'quantity', type: 'Int', description: 'Quantity being returned' },
        ],
        relations: ['Return', 'OrderItem', 'Product', 'ProductVariant'],
        indexes: ['returnId', 'orderItemId'],
        description: 'Individual items in a return request.',
      },
    ],
    description: 'Return and refund management with status tracking and image uploads.',
  },
  {
    title: 'Support',
    models: [
      {
        name: 'SupportTicket',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'ticketNumber', type: 'String (unique)', description: 'Human-readable ticket number' },
          { name: 'userId', type: 'String', description: 'Customer user' },
          { name: 'organizationId', type: 'String?', description: 'Supplier organization (nullable)' },
          { name: 'subject', type: 'String', description: 'Ticket subject' },
          { name: 'status', type: 'TicketStatus', description: 'OPEN, IN_PROGRESS, RESOLVED, CLOSED' },
          { name: 'priority', type: 'TicketPriority', description: 'LOW, MEDIUM, HIGH, URGENT' },
          { name: 'isEscalated', type: 'Boolean', description: 'Escalated to admin' },
        ],
        relations: ['User', 'Organization?', 'TicketMessage[]', 'TicketAttachment[]'],
        indexes: ['userId', 'organizationId', 'ticketNumber (unique)', 'status', 'priority', 'isEscalated'],
        description: 'Customer support ticket system with priority and escalation support.',
      },
      {
        name: 'TicketMessage',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'ticketId', type: 'String', description: 'Parent ticket' },
          { name: 'userId', type: 'String?', description: 'Message author (null for system)' },
          { name: 'message', type: 'String (Text)', description: 'Message content' },
          { name: 'isInternal', type: 'Boolean', description: 'Internal notes not visible to customer' },
        ],
        relations: ['SupportTicket'],
        indexes: ['ticketId', 'userId', 'createdAt'],
        description: 'Ticket messages with support for internal notes.',
      },
    ],
    description: 'Customer support ticket system with messaging and file attachments.',
  },
  {
    title: 'Shopping',
    models: [
      {
        name: 'CartItem',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'userId', type: 'String', description: 'Customer user' },
          { name: 'variantId', type: 'String', description: 'Product variant' },
          { name: 'quantity', type: 'Int', description: 'Quantity in cart' },
        ],
        relations: ['User', 'Product', 'ProductVariant'],
        indexes: ['unique(userId, variantId)', 'userId', 'variantId'],
        description: 'Shopping cart items. One entry per user-variant combination.',
      },
      {
        name: 'Review',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'productId', type: 'String', description: 'Product reference' },
          { name: 'variantId', type: 'String?', description: 'Optional variant reference' },
          { name: 'userId', type: 'String', description: 'Reviewer user' },
          { name: 'rating', type: 'Int', description: 'Rating (1-5)' },
          { name: 'title', type: 'String?', description: 'Review title' },
          { name: 'comment', type: 'String?', description: 'Review text' },
          { name: 'status', type: 'String', description: 'pending, approved, rejected, flagged' },
          { name: 'moderationNotes', type: 'String?', description: 'Moderator notes' },
          { name: 'moderatedBy', type: 'String?', description: 'User who moderated' },
          { name: 'moderatedAt', type: 'DateTime?', description: 'Moderation timestamp' },
          { name: 'verifiedPurchase', type: 'Boolean', description: 'From verified purchase' },
          { name: 'isAnonymous', type: 'Boolean', description: 'Anonymous review' },
          { name: 'helpfulCount', type: 'Int', description: 'Number of helpful votes' },
        ],
        relations: ['Product', 'ProductVariant?', 'User', 'ReviewMedia[]', 'ReviewHelpfulVote[]', 'ReviewFlag[]'],
        indexes: ['unique(productId, userId)', 'productId, status', 'userId', 'rating', 'status'],
        description: 'Product reviews with moderation. Supports media attachments, helpful votes, and variant-specific reviews.',
      },
      {
        name: 'ReviewMedia',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'reviewId', type: 'String', description: 'Review reference' },
          { name: 's3Key', type: 'String', description: 'S3 key for media file' },
          { name: 'url', type: 'String?', description: 'Media URL' },
          { name: 'mediaType', type: 'String', description: 'image or video' },
          { name: 'orderIndex', type: 'Int', description: 'Display order' },
        ],
        relations: ['Review'],
        indexes: ['reviewId, orderIndex'],
        description: 'Media attachments for reviews (images and videos).',
      },
      {
        name: 'ReviewHelpfulVote',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'reviewId', type: 'String', description: 'Review reference' },
          { name: 'userId', type: 'String', description: 'User who voted' },
          { name: 'isHelpful', type: 'Boolean', description: 'true = helpful, false = not helpful' },
        ],
        relations: ['Review', 'User'],
        indexes: ['unique(reviewId, userId)', 'reviewId', 'userId'],
        description: 'Helpful votes on reviews. Users can mark reviews as helpful or not helpful.',
      },
      {
        name: 'ReviewFlag',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'reviewId', type: 'String', description: 'Review reference' },
          { name: 'userId', type: 'String', description: 'User who flagged' },
          { name: 'reason', type: 'String?', description: 'Flag reason (spam, inappropriate, fake, other)' },
          { name: 'notes', type: 'String?', description: 'Additional notes' },
        ],
        relations: ['Review', 'User'],
        indexes: ['unique(reviewId, userId)', 'reviewId'],
        description: 'Review flags for moderation. Users can flag reviews for review by moderators.',
      },
    ],
    description: 'Shopping cart, wishlist, and product reviews with moderation, media attachments, helpful votes, and flagging.',
  },
  {
    title: 'Finance',
    models: [
      {
        name: 'SupplierPayout',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'organizationId', type: 'String', description: 'Supplier organization' },
          { name: 'amount', type: 'Decimal(10,2)', description: 'Payout amount' },
          { name: 'status', type: 'PayoutStatus', description: 'PENDING, PROCESSING, COMPLETED, FAILED' },
          { name: 'periodStart', type: 'DateTime', description: 'Period start date' },
          { name: 'periodEnd', type: 'DateTime', description: 'Period end date' },
          { name: 'commission', type: 'Decimal(10,2)', description: 'Commission deducted' },
        ],
        relations: ['Organization', 'Transaction[]'],
        indexes: ['organizationId', 'status', 'periodStart, periodEnd'],
        description: 'Supplier payout records with period-based aggregation.',
      },
      {
        name: 'Transaction',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'payoutId', type: 'String?', description: 'Related payout (if applicable)' },
          { name: 'type', type: 'TransactionType', description: 'ORDER_PAYMENT, COMMISSION, PAYOUT, REFUND, ADJUSTMENT' },
          { name: 'amount', type: 'Decimal(10,2)', description: 'Transaction amount' },
          { name: 'status', type: 'TransactionStatus', description: 'PENDING, COMPLETED, FAILED' },
          { name: 'referenceId', type: 'String?', description: 'Related entity ID (order, return, etc.)' },
          { name: 'referenceType', type: 'String?', description: 'Entity type (order, return, etc.)' },
        ],
        relations: ['SupplierPayout?'],
        indexes: ['payoutId', 'organizationId', 'type', 'status', 'referenceId, referenceType'],
        description: 'Financial transaction records. Links to orders, payouts, and returns.',
      },
    ],
    description: 'Financial transactions, supplier payouts, and commission management.',
  },
  {
    title: 'System',
    models: [
      {
        name: 'AuditLog',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'userId', type: 'String?', description: 'User who performed action' },
          { name: 'action', type: 'String', description: 'Action type (e.g., "product.created")' },
          { name: 'resource', type: 'String', description: 'Resource type (e.g., "product")' },
          { name: 'resourceId', type: 'String?', description: 'Resource ID' },
          { name: 'changes', type: 'Json?', description: 'Before/after changes' },
          { name: 'ipAddress', type: 'String?', description: 'IP address' },
          { name: 'userAgent', type: 'String?', description: 'User agent string' },
        ],
        relations: ['User?'],
        indexes: ['userId', 'action', 'resource, resourceId', 'createdAt'],
        description: 'Audit trail for all system actions. Tracks changes with before/after data.',
      },
      {
        name: 'ProductStat',
        fields: [
          { name: 'productId', type: 'String (UUID)', description: 'Product reference (primary key)' },
          { name: 'ratingAvg', type: 'Decimal(3,2)?', description: 'Average rating' },
          { name: 'ratingCount', type: 'Int', description: 'Number of ratings' },
          { name: 'ratingDistribution', type: 'Json?', description: 'Rating breakdown (1-5 stars)' },
          { name: 'reviewCount', type: 'Int', description: 'Total review count' },
          { name: 'helpfulReviewCount', type: 'Int', description: 'Number of helpful reviews' },
          { name: 'verifiedPurchaseCount', type: 'Int', description: 'Number of verified purchase reviews' },
        ],
        relations: ['Product'],
        indexes: ['ratingAvg, ratingCount (desc)'],
        description: 'Denormalized product statistics for fast queries. Updated via triggers or background jobs.',
      },
      {
        name: 'Outbox',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'eventType', type: 'String', description: 'Event type (e.g., "product.created")' },
          { name: 'aggregateType', type: 'String', description: 'Aggregate type (product, variant, review, inventory)' },
          { name: 'aggregateId', type: 'String', description: 'Aggregate ID' },
          { name: 'payload', type: 'Json', description: 'Full event payload' },
          { name: 'metadata', type: 'Json?', description: 'Additional metadata' },
          { name: 'status', type: 'String', description: 'pending, processing, completed, failed' },
          { name: 'retryCount', type: 'Int', description: 'Number of retry attempts' },
          { name: 'errorMessage', type: 'String?', description: 'Error message if failed' },
          { name: 'processedAt', type: 'DateTime?', description: 'When event was processed' },
        ],
        relations: [],
        indexes: ['status, createdAt', 'aggregateType, aggregateId', 'status, retryCount, createdAt'],
        description: 'Transactional outbox for event-driven synchronization. Ensures search index (Meilisearch) stays in sync with database changes.',
      },
      {
        name: 'InventoryReservation',
        fields: [
          { name: 'id', type: 'String (UUID)', description: 'Primary key' },
          { name: 'variantId', type: 'String', description: 'Product variant' },
          { name: 'locationId', type: 'String?', description: 'Warehouse location' },
          { name: 'quantity', type: 'Int', description: 'Reserved quantity' },
          { name: 'reservationToken', type: 'String (unique)', description: 'Unique reservation token' },
          { name: 'expiresAt', type: 'DateTime', description: 'Reservation expiration time' },
          { name: 'status', type: 'String', description: 'pending, confirmed, released, expired' },
          { name: 'orderId', type: 'String?', description: 'Related order ID' },
        ],
        relations: ['ProductVariant'],
        indexes: ['variantId, status', 'reservationToken', 'expiresAt', 'orderId'],
        description: 'Temporary inventory reservations for cart/checkout. Prevents overselling during payment processing.',
      },
    ],
    description: 'System-level models for auditing, file management, analytics, event-driven sync, and inventory reservations.',
  },
];

export default function DocumentationPage() {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [expandedApis, setExpandedApis] = useState<Set<string>>(new Set());
  const [expandedSchemas, setExpandedSchemas] = useState<Set<string>>(new Set());
  const [expandedWorkflows, setExpandedWorkflows] = useState<Set<string>>(new Set());

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const toggleApi = (api: string) => {
    setExpandedApis((prev) => {
      const next = new Set(prev);
      if (next.has(api)) {
        next.delete(api);
      } else {
        next.add(api);
      }
      return next;
    });
  };

  const toggleSchema = (schema: string) => {
    setExpandedSchemas((prev) => {
      const next = new Set(prev);
      if (next.has(schema)) {
        next.delete(schema);
      } else {
        next.add(schema);
      }
      return next;
    });
  };

  const toggleWorkflow = (workflow: string) => {
    setExpandedWorkflows((prev) => {
      const next = new Set(prev);
      if (next.has(workflow)) {
        next.delete(workflow);
      } else {
        next.add(workflow);
      }
      return next;
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Documentation
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">
          API Documentation & System Guide
        </h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Complete API reference, database schema, and architecture documentation.
        </p>
      </div>

      {/* Repository Overview */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={() => toggleSection('overview')}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Repository Overview
            </h2>
          </div>
          {expandedSections.has('overview') ? (
            <ChevronDown className="h-5 w-5 text-gray-500" />
          ) : (
            <ChevronRight className="h-5 w-5 text-gray-500" />
          )}
        </button>
        {expandedSections.has('overview') && (
          <div className="mt-6 space-y-4 text-sm text-gray-600 dark:text-gray-400">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">What is this platform?</h3>
              <p>
                This is a multi-supplier e-commerce platform built with Next.js, TypeScript, Prisma, and PostgreSQL.
                It supports multiple suppliers, customers, and administrators with role-based access control.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Key Features</h3>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Multi-supplier marketplace with organization management</li>
                <li>Flexible product catalog with variants, attributes, and categories</li>
                <li>Order management with payments, shipping, and returns</li>
                <li>Customer support ticket system</li>
                <li>Review and rating system with moderation</li>
                <li>Role-based access control (RBAC) with permissions</li>
                <li>Financial management with supplier payouts and commissions</li>
                <li>Search functionality with Meilisearch integration</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Tech Stack</h3>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li><strong>Frontend:</strong> Next.js 14 (App Router), React, TypeScript, Tailwind CSS</li>
                <li><strong>Backend:</strong> Next.js API Routes, Prisma ORM</li>
                <li><strong>Database:</strong> PostgreSQL</li>
                <li><strong>Search:</strong> Meilisearch (optional, with DB fallback)</li>
                <li><strong>Authentication:</strong> JWT tokens, NextAuth.js</li>
                <li><strong>File Storage:</strong> Local filesystem (configurable)</li>
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Architecture & Interactions */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={() => toggleSection('architecture')}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Code className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Architecture & How Things Interact
            </h2>
          </div>
          {expandedSections.has('architecture') ? (
            <ChevronDown className="h-5 w-5 text-gray-500" />
          ) : (
            <ChevronRight className="h-5 w-5 text-gray-500" />
          )}
        </button>
        {expandedSections.has('architecture') && (
          <div className="mt-6 space-y-6 text-sm text-gray-600 dark:text-gray-400">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">System Architecture</h3>
              <div className="space-y-3">
                <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">1. Client Layer</h4>
                  <p>Next.js frontend with React components, client-side state management, and server components for data fetching.</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">2. API Layer</h4>
                  <p>Next.js API routes handle HTTP requests, authentication, authorization, and business logic. Routes are organized by domain (admin, customer, supplier, public).</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">3. Service Layer</h4>
                  <p>Business logic, data validation, and external service integrations (email, search, file storage).</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">4. Data Layer</h4>
                  <p>Prisma ORM provides type-safe database access. PostgreSQL stores all data with proper indexes and relationships.</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Request Flow</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs bg-indigo-100 dark:bg-indigo-900 px-2 py-1 rounded">1</span>
                  <span>Client makes HTTP request to API route</span>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400 ml-6" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs bg-indigo-100 dark:bg-indigo-900 px-2 py-1 rounded">2</span>
                  <span>API route extracts and validates authentication token</span>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400 ml-6" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs bg-indigo-100 dark:bg-indigo-900 px-2 py-1 rounded">3</span>
                  <span>Authorization check (role/permission validation)</span>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400 ml-6" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs bg-indigo-100 dark:bg-indigo-900 px-2 py-1 rounded">4</span>
                  <span>Business logic execution (data processing, validation)</span>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400 ml-6" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs bg-indigo-100 dark:bg-indigo-900 px-2 py-1 rounded">5</span>
                  <span>Database query via Prisma ORM</span>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400 ml-6" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs bg-indigo-100 dark:bg-indigo-900 px-2 py-1 rounded">6</span>
                  <span>Response returned to client (JSON format)</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">User Roles & Permissions</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">Customer</h4>
                  <p className="text-xs">Browse products, place orders, manage cart, view orders, create support tickets</p>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <h4 className="font-semibold text-green-900 dark:text-green-300 mb-1">Supplier</h4>
                  <p className="text-xs">Manage products, view orders, fulfill orders, manage inventory, handle returns</p>
                </div>
                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <h4 className="font-semibold text-purple-900 dark:text-purple-300 mb-1">Admin</h4>
                  <p className="text-xs">Full platform access, user management, product approval, order oversight, analytics</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Data Relationships</h3>
              <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg space-y-2 text-xs">
                <p><strong>User</strong> → belongs to <strong>Organization</strong> (via OrganizationUser)</p>
                <p><strong>Product</strong> → belongs to <strong>Organization</strong> and <strong>Category</strong></p>
                <p><strong>ProductVariant</strong> → belongs to <strong>Product</strong></p>
                <p><strong>Order</strong> → belongs to <strong>User</strong> and <strong>Organization</strong></p>
                <p><strong>OrderItem</strong> → belongs to <strong>Order</strong> and <strong>ProductVariant</strong></p>
                <p><strong>Review</strong> → belongs to <strong>Product</strong> and <strong>User</strong></p>
                <p><strong>SupportTicket</strong> → belongs to <strong>User</strong> and optionally <strong>Order</strong></p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Detailed Interaction Flows */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={() => toggleSection('workflows')}
          className="flex w-full items-center justify-between text-left mb-6"
        >
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              System Interactions & Workflows
            </h2>
          </div>
          {expandedSections.has('workflows') ? (
            <ChevronDown className="h-5 w-5 text-gray-500" />
          ) : (
            <ChevronRight className="h-5 w-5 text-gray-500" />
          )}
        </button>
        {expandedSections.has('workflows') && (
        <div className="space-y-6">
          {/* Order Flow */}
          <div className="border border-gray-200 dark:border-slate-700 rounded-lg">
            <button
              onClick={() => toggleWorkflow('order')}
              className="w-full flex items-center justify-between p-5 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Order Processing Flow
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Complete flow from cart to delivery, showing how different models interact.
                </p>
              </div>
              {expandedWorkflows.has('order') ? (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronRight className="h-5 w-5 text-gray-500" />
              )}
            </button>
            {expandedWorkflows.has('order') && (
            <div className="px-5 pb-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  1
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Cart Management</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Customer adds items to <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">CartItem</code>.
                  </p>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>CartItem</code> - Stores user, variantId, quantity</li>
                      <li><code>ProductVariant</code> - Validates stock availability</li>
                      <li><code>Inventory</code> - Checks availableQuantity (quantity - reservedQuantity)</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Cart needs to track which variants user wants and validate stock in real-time. Inventory reservations prevent overselling.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  2
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Checkout & Order Creation</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Customer proceeds to checkout, creating <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">Order</code> and <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">OrderItem</code> records.
                  </p>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Order</code> - Created with status PENDING, links to User and Organization</li>
                      <li><code>OrderItem</code> - One per variant, stores price at order time (historical accuracy)</li>
                      <li><code>ShippingAddress</code> - Customer delivery address</li>
                      <li><code>InventoryReservation</code> - Temporarily reserves stock (expires if not confirmed)</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Order captures exact state at purchase time. Price stored in OrderItem prevents issues if product price changes later. Inventory reservation prevents double-booking during payment processing.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  3
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Payment Processing</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Payment gateway processes payment, creating <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">Payment</code> record.
                  </p>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Payment</code> - Records payment method, amount, gateway transaction ID</li>
                      <li><code>Order</code> - paymentStatus updated to PAID</li>
                      <li><code>Transaction</code> - Financial record created (type: ORDER_PAYMENT)</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Separate Payment model allows multiple payment attempts, refunds, and tracking gateway responses. Transaction model provides financial audit trail.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  4
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Order Confirmation & Inventory Update</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Order confirmed, inventory deducted, cart cleared.
                  </p>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Order</code> - status → CONFIRMED</li>
                      <li><code>ProductVariant</code> - stockQuantity decreased, reservedQuantity decreased</li>
                      <li><code>Inventory</code> - quantity and reservedQuantity updated per location</li>
                      <li><code>CartItem</code> - Deleted (order items moved to OrderItem)</li>
                      <li><code>InventoryReservation</code> - status → confirmed</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Inventory must be updated atomically to prevent overselling. Cart cleared to free up reserved stock. Multi-location inventory tracked separately.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  5
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Fulfillment & Shipping</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Supplier fulfills order, updates status, creates delivery logs.
                  </p>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Order</code> - fulfillmentStatus → SHIPPED, shippedAt timestamp set</li>
                      <li><code>DeliveryLog</code> - Tracking updates (picked up, in transit, out for delivery)</li>
                      <li><code>Order</code> - status → DELIVERED, deliveredAt timestamp when completed</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>DeliveryLog provides granular tracking for customers. Separate fulfillmentStatus allows independent tracking of shipping vs payment status.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  6
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Supplier Payout</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Platform calculates commission and creates payout record.
                  </p>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>SupplierPayout</code> - Aggregates orders for period, calculates commission</li>
                      <li><code>CommissionSetting</code> - Determines commission rate (global or per-organization)</li>
                      <li><code>Transaction</code> - Records commission deduction (type: COMMISSION)</li>
                      <li><code>Transaction</code> - Records payout (type: PAYOUT)</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Payouts are batched for efficiency. Commission calculated from CommissionSetting (can vary by category/organization). Transaction model provides complete financial audit trail.</p>
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* Product Creation Flow */}
          <div className="border border-gray-200 dark:border-slate-700 rounded-lg">
            <button
              onClick={() => toggleWorkflow('product')}
              className="w-full flex items-center justify-between p-5 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Product Creation & Approval Flow
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  How suppliers create products and how they get approved by admins.
                </p>
              </div>
              {expandedWorkflows.has('product') ? (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronRight className="h-5 w-5 text-gray-500" />
              )}
            </button>
            {expandedWorkflows.has('product') && (
            <div className="px-5 pb-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  1
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Supplier Creates Product</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Supplier creates <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">Product</code> with status DRAFT.
                  </p>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Product</code> - Created with organizationId, categoryId, basic info</li>
                      <li><code>ProductAttribute</code> - Material, pattern, design stored as normalized attributes</li>
                      <li><code>ProductImage</code> - Product images uploaded</li>
                      <li><code>ProductVariant</code> - Variants created with sizes, colors, prices</li>
                      <li><code>VariantAttribute</code> - Size, color stored as normalized attributes</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>DRAFT status allows supplier to work on product before submission. Normalized attributes (ProductAttribute/VariantAttribute) enable efficient filtering and search, unlike JSON attributes.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  2
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Product Submission</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Supplier submits product for approval, status changes to PENDING_APPROVAL.
                  </p>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Product</code> - status → PENDING_APPROVAL</li>
                      <li><code>AuditLog</code> - Records product.submitted action</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>PENDING_APPROVAL status queues product for admin review. AuditLog tracks who submitted and when for accountability.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  3
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Admin Review</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Admin reviews product details, images, variants, and attributes.
                  </p>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Product</code> - Admin views all details via relations</li>
                      <li><code>ProductAttribute</code> - Checks material, pattern attributes</li>
                      <li><code>ProductVariant</code> - Reviews pricing, SKUs, stock</li>
                      <li><code>Category</code> - Validates correct category assignment</li>
                      <li><code>AttributeDefinition</code> - Ensures attributes match category requirements</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Admin needs to verify product quality, pricing, categorization, and attribute completeness before making it visible to customers.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  4
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Approval or Rejection</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Admin approves (APPROVED) or rejects (REJECTED) the product.
                  </p>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Product</code> - status → APPROVED or REJECTED</li>
                      <li><code>Product</code> - isActive set to true if approved</li>
                      <li><code>AuditLog</code> - Records product.approved or product.rejected action</li>
                      <li><code>Outbox</code> - Event created for search index update (if approved)</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>APPROVED products become visible to customers. REJECTED products can be edited and resubmitted. Outbox ensures search index (Meilisearch) stays in sync with database changes.</p>
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* Return Flow */}
          <div className="border border-gray-200 dark:border-slate-700 rounded-lg">
            <button
              onClick={() => toggleWorkflow('return')}
              className="w-full flex items-center justify-between p-5 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Return & Refund Flow
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  How customers return products and get refunds processed.
                </p>
              </div>
              {expandedWorkflows.has('return') ? (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronRight className="h-5 w-5 text-gray-500" />
              )}
            </button>
            {expandedWorkflows.has('return') && (
            <div className="px-5 pb-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  1
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Customer Initiates Return</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Customer creates <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">Return</code> request with reason.
                  </p>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Return</code> - Created with status PENDING, links to Order</li>
                      <li><code>ReturnItem</code> - One per OrderItem being returned</li>
                      <li><code>ReturnImage</code> - Customer uploads photos of damaged/wrong items</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Return must reference original Order and OrderItems for accurate tracking. Images help supplier verify return reason. Status PENDING requires supplier approval.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  2
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Supplier Review</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Supplier reviews return request and images, approves or rejects.
                  </p>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Return</code> - status → APPROVED or REJECTED</li>
                      <li><code>ReturnStatusLog</code> - Records status change with notes</li>
                      <li><code>Return</code> - rejectedReason stored if rejected</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Supplier needs to verify return validity before processing. StatusLog provides audit trail. Rejection reason helps customer understand decision.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  3
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Pickup & Receipt</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Return items picked up and received by supplier.
                  </p>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Return</code> - status → PICKED_UP → RECEIVED</li>
                      <li><code>ReturnStatusLog</code> - Each status change logged</li>
                      <li><code>ProductVariant</code> - stockQuantity increased (restocked)</li>
                      <li><code>Inventory</code> - quantity updated per location</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Status tracking ensures customer knows return progress. Inventory must be restocked when items received. Multi-step process prevents premature refunds.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  4
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Refund Processing</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Refund amount calculated and processed via payment gateway.
                  </p>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>Return</code> - refundAmount calculated, refundStatus → PROCESSING</li>
                      <li><code>Payment</code> - Refund processed via original payment gateway</li>
                      <li><code>Transaction</code> - Records refund (type: REFUND)</li>
                      <li><code>Return</code> - refundStatus → COMPLETED when successful</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Refund must go through original payment method. Transaction model tracks financial movement. Separate refundStatus allows tracking refund separately from return status.</p>
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* Attribute System Flow */}
          <div className="border border-gray-200 dark:border-slate-700 rounded-lg">
            <button
              onClick={() => toggleWorkflow('attribute')}
              className="w-full flex items-center justify-between p-5 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Attribute System & Filtering Flow
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  How the flexible attribute system enables efficient filtering and search.
                </p>
              </div>
              {expandedWorkflows.has('attribute') ? (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronRight className="h-5 w-5 text-gray-500" />
              )}
            </button>
            {expandedWorkflows.has('attribute') && (
            <div className="px-5 pb-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center font-semibold text-orange-700 dark:text-orange-300 text-sm">
                  1
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Attribute Definition</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    System defines attributes via <code className="bg-gray-100 dark:bg-slate-800 px-1 rounded">AttributeDefinition</code>.
                  </p>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>AttributeDefinition</code> - Defines key (e.g., "color"), type (SELECT), scope (VARIANT)</li>
                      <li><code>AttributeValue</code> - Predefined values (e.g., "Red", "Blue", "Green")</li>
                      <li><code>CategoryAttributeDefinition</code> - Maps which attributes apply to which categories</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Centralized definition ensures consistency. Predefined values (AttributeValue) enable dropdowns and prevent typos. Category mapping ensures only relevant attributes shown per category.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center font-semibold text-orange-700 dark:text-orange-300 text-sm">
                  2
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Product/Variant Assignment</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    When product/variant created, attributes stored in normalized tables.
                  </p>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>ProductAttribute</code> - Product-level: material="Cotton", pattern="Striped"</li>
                      <li><code>VariantAttribute</code> - Variant-level: size="L", color="Blue"</li>
                      <li><code>Product</code> - attributesJson (legacy, for backward compatibility)</li>
                      <li><code>ProductVariant</code> - attributes (JSONB, legacy)</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Normalized tables (ProductAttribute/VariantAttribute) enable efficient filtering via indexes. JSON fields kept for flexibility but normalized preferred for queries. Index on (attributeDefinitionId, value) enables fast filtering.</p>
                  </div>
                </div>
              </div>

              <ArrowRight className="h-6 w-6 text-gray-400 ml-4" />

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center font-semibold text-orange-700 dark:text-orange-300 text-sm">
                  3
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Filtering & Search</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Customer filters products by attributes using normalized tables.
                  </p>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded text-xs">
                    <p className="font-semibold mb-1">Models Involved:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li><code>ProductAttribute</code> - Filtered by attributeDefinitionId="material" AND value="Cotton"</li>
                      <li><code>VariantAttribute</code> - Filtered by attributeDefinitionId="color" AND value="Blue"</li>
                      <li><code>Product</code> - Joined with filtered attributes</li>
                      <li><code>ProductVariant</code> - Joined for variant-level filters</li>
                    </ul>
                    <p className="mt-2 font-semibold">Why:</p>
                    <p>Index on (attributeDefinitionId, value) makes filtering extremely fast. Normalized structure allows complex queries (e.g., material=Cotton AND color=Blue) efficiently. JSON fields would require full table scans.</p>
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>
        )}
      </section>

      {/* Catalog Creation Sequence */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={() => toggleSection('catalog-sequence')}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Package className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Catalog Creation Sequence
            </h2>
          </div>
          {expandedSections.has('catalog-sequence') ? (
            <ChevronDown className="h-5 w-5 text-gray-500" />
          ) : (
            <ChevronRight className="h-5 w-5 text-gray-500" />
          )}
        </button>
        {expandedSections.has('catalog-sequence') && (
          <div className="mt-6 space-y-6 text-sm text-gray-600 dark:text-gray-400">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-blue-900 dark:text-blue-300 mb-2">
                <strong>Important:</strong> Catalog data must be created in a specific order due to foreign key dependencies. 
                Follow this sequence exactly to avoid errors.
              </p>
            </div>

            <div className="space-y-4">
              {/* Step 1 */}
              <div className="flex items-start gap-3 border-l-4 border-indigo-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  1
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">ProductType</h3>
                  <p className="mb-2">Create the product type first (e.g., "clothing", "electronics").</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>key (unique identifier, e.g., "clothing")</li>
                      <li>name (display name, e.g., "Clothing")</li>
                      <li>isActive (boolean)</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Clothing:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto">
{`{
  key: "clothing",
  name: "Clothing",
  description: "All types of clothing and apparel",
  isActive: true
}`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Electronics (commented example):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto">
{`// {
//   key: "electronics",
//   name: "Electronics",
//   description: "Electronic devices and gadgets",
//   isActive: true
// }`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Furniture (commented example):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto">
{`// {
//   key: "furniture",
//   name: "Furniture",
//   description: "Home and office furniture",
//   isActive: true
// }`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why first:</strong> Categories and AttributeDefinitions require a productTypeId reference.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-3 border-l-4 border-indigo-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  2
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Categories</h3>
                  <p className="mb-2">Create categories linked to the ProductType.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>name (e.g., "Men's T-Shirts")</li>
                      <li>slug (unique, URL-friendly, e.g., "mens-tshirts")</li>
                      <li>productTypeId (reference to ProductType)</li>
                      <li>isActive (boolean)</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Clothing Categories:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto">
{`// Men's
{ name: "Men's T-Shirts", slug: "mens-tshirts", productTypeId: clothingId }
{ name: "Men's Jeans", slug: "mens-jeans", productTypeId: clothingId }
{ name: "Men's Shirts", slug: "mens-shirts", productTypeId: clothingId }

// Women's
{ name: "Women's Dresses", slug: "womens-dresses", productTypeId: clothingId }
{ name: "Women's Sarees", slug: "womens-saree", productTypeId: clothingId }
{ name: "Women's Kurtas", slug: "womens-kurtas", productTypeId: clothingId }`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Electronics Categories (commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto">
{`// {
//   name: "Smartphones",
//   slug: "smartphones",
//   productTypeId: electronicsId
// }
// {
//   name: "Laptops",
//   slug: "laptops",
//   productTypeId: electronicsId
// }
// {
//   name: "Headphones",
//   slug: "headphones",
//   productTypeId: electronicsId
// }`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Furniture Categories (commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto">
{`// {
//   name: "Sofas",
//   slug: "sofas",
//   productTypeId: furnitureId
// }
// {
//   name: "Tables",
//   slug: "tables",
//   productTypeId: furnitureId
// }
// {
//   name: "Chairs",
//   slug: "chairs",
//   productTypeId: furnitureId
// }`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why second:</strong> Products require a categoryId. Categories can be hierarchical (parentId optional).
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-3 border-l-4 border-indigo-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  3
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">AttributeDefinitions</h3>
                  <p className="mb-2">Define all possible attributes (color, size, material, etc.).</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>key (unique, e.g., "color", "size", "material")</li>
                      <li>name (display name, e.g., "Color", "Size")</li>
                      <li>type (TEXT, NUMBER, BOOLEAN, SELECT)</li>
                      <li>scope (PRODUCT or VARIANT)</li>
                      <li>productTypeId (reference to ProductType)</li>
                    </ul>
                    <p className="mt-2"><strong>Common attributes:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Variant-level: color, size, print</li>
                      <li>Product-level: material, pattern, design</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Clothing Attributes:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// Variant-level (different per variant)
{
  key: "color",
  name: "Color",
  type: "SELECT",
  scope: "VARIANT",
  isVariant: true,
  widgetType: "color_picker"
}
{
  key: "size",
  name: "Size",
  type: "SELECT",
  scope: "VARIANT",
  isVariant: true,
  widgetType: "select"
}

// Product-level (same for all variants)
{
  key: "material",
  name: "Material",
  type: "SELECT",
  scope: "PRODUCT",
  isMultiValued: true,
  widgetType: "multiselect"
}
{
  key: "pattern",
  name: "Pattern",
  type: "SELECT",
  scope: "PRODUCT",
  isMultiValued: true,
  widgetType: "multiselect"
}`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Electronics Attributes (commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// {
//   key: "storage",
//   name: "Storage",
//   type: "SELECT",
//   scope: "VARIANT",
//   widgetType: "select"
//   // Values: "64GB", "128GB", "256GB", "512GB"
// }
// {
//   key: "ram",
//   name: "RAM",
//   type: "SELECT",
//   scope: "VARIANT",
//   widgetType: "select"
//   // Values: "4GB", "8GB", "16GB"
// }
// {
//   key: "brand",
//   name: "Brand",
//   type: "SELECT",
//   scope: "PRODUCT",
//   widgetType: "select"
//   // Values: "Apple", "Samsung", "OnePlus"
// }`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Furniture Attributes (commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// {
//   key: "color",
//   name: "Color",
//   type: "SELECT",
//   scope: "VARIANT",
//   widgetType: "color_picker"
// }
// {
//   key: "material",
//   name: "Material",
//   type: "SELECT",
//   scope: "PRODUCT",
//   widgetType: "select"
//   // Values: "Wood", "Metal", "Plastic", "Leather"
// }
// {
//   key: "dimensions",
//   name: "Dimensions",
//   type: "TEXT",
//   scope: "PRODUCT",
//   widgetType: "text"
//   // Values: "120x60x75 cm"
// }`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why third:</strong> AttributeValues and CategoryAttributeDefinitions require attributeDefinitionId.
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex items-start gap-3 border-l-4 border-indigo-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  4
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">AttributeValues</h3>
                  <p className="mb-2">Create predefined values for SELECT-type attributes (e.g., "Red", "Blue" for color).</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>attributeDefinitionId (reference to AttributeDefinition)</li>
                      <li>value (the actual value, e.g., "Red")</li>
                      <li>displayName (optional, e.g., "Red" or "Cherry Red")</li>
                      <li>order (display order)</li>
                      <li>isActive (boolean)</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Color Values (Clothing):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// For color attributeDefinition
{ value: "Black", displayName: "Black", hexCode: "#000000" }
{ value: "White", displayName: "White", hexCode: "#FFFFFF" }
{ value: "Navy", displayName: "Navy Blue", hexCode: "#000080" }
{ value: "Red", displayName: "Red", hexCode: "#FF0000" }
{ value: "Blue", displayName: "Blue", hexCode: "#0000FF" }`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Size Values (Clothing):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// For size attributeDefinition
{ value: "XS", displayName: "Extra Small" }
{ value: "S", displayName: "Small" }
{ value: "M", displayName: "Medium" }
{ value: "L", displayName: "Large" }
{ value: "XL", displayName: "Extra Large" }
{ value: "28", displayName: "28" }  // Waist size
{ value: "30", displayName: "30" }`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Storage Values (Electronics - commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// For storage attributeDefinition
// { value: "64GB", displayName: "64 GB" }
// { value: "128GB", displayName: "128 GB" }
// { value: "256GB", displayName: "256 GB" }
// { value: "512GB", displayName: "512 GB" }
// { value: "1TB", displayName: "1 TB" }`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why fourth:</strong> Used by ProductAttributes and VariantAttributes when storing SELECT values.
                  </p>
                </div>
              </div>

              {/* Step 5 */}
              <div className="flex items-start gap-3 border-l-4 border-indigo-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-semibold text-indigo-700 dark:text-indigo-300 text-sm">
                  5
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">CategoryAttributeDefinition</h3>
                  <p className="mb-2">Map which attributes apply to which categories.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>categoryId (reference to Category)</li>
                      <li>attributeDefinitionId (reference to AttributeDefinition)</li>
                      <li>isRequired (boolean - whether attribute is mandatory for this category)</li>
                      <li>order (display order in forms)</li>
                    </ul>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why fifth:</strong> Defines which attributes are valid/required for each category. 
                    Example: T-shirts need size and color, but sarees need length and material.
                  </p>
                </div>
              </div>

              {/* Step 6 */}
              <div className="flex items-start gap-3 border-l-4 border-green-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  6
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Brands (Optional)</h3>
                  <p className="mb-2">Create brand records if products are brand-specific.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>name (unique brand name)</li>
                      <li>slug (unique, URL-friendly)</li>
                      <li>isActive (boolean)</li>
                    </ul>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Note:</strong> Products can exist without brands (brandId is nullable).
                  </p>
                </div>
              </div>

              {/* Step 7 */}
              <div className="flex items-start gap-3 border-l-4 border-green-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  7
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Organizations (Suppliers)</h3>
                  <p className="mb-2">Create supplier organizations before creating products.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>name (organization name)</li>
                      <li>slug (unique, URL-friendly)</li>
                      <li>status (PENDING, ACTIVE, SUSPENDED, REJECTED)</li>
                      <li>onboardingStatus (PENDING, APPROVED, REJECTED)</li>
                    </ul>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why seventh:</strong> Products require an organizationId (every product belongs to a supplier).
                  </p>
                </div>
              </div>

              {/* Step 8 */}
              <div className="flex items-start gap-3 border-l-4 border-purple-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  8
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Products</h3>
                  <p className="mb-2">Create product records with basic information.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>organizationId (reference to Organization)</li>
                      <li>categoryId (reference to Category)</li>
                      <li>name (product name)</li>
                      <li>slug (unique per organization)</li>
                      <li>minPrice, maxPrice (calculated from variants)</li>
                      <li>status (DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, ARCHIVED)</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Clothing Product:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`{
  organizationId: "org-123",
  categoryId: "mens-tshirts-cat-id",
  name: "Classic Cotton T-Shirt",
  slug: "classic-cotton-tshirt",
  description: "Comfortable 100% cotton t-shirt...",
  minPrice: 499.00,
  maxPrice: 899.00,
  status: "PENDING_APPROVAL",
  isActive: true
}`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Electronics Product (commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// {
//   organizationId: "org-456",
//   categoryId: "smartphones-cat-id",
//   name: "Premium Smartphone Pro",
//   slug: "premium-smartphone-pro",
//   description: "Latest flagship smartphone...",
//   minPrice: 29999.00,
//   maxPrice: 89999.00,
//   status: "PENDING_APPROVAL",
//   isActive: true
// }`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why eighth:</strong> ProductAttributes, ProductVariants, and ProductImages require a productId.
                  </p>
                </div>
              </div>

              {/* Step 9 */}
              <div className="flex items-start gap-3 border-l-4 border-purple-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  9
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">ProductAttributes</h3>
                  <p className="mb-2">Assign product-level attributes (material, pattern, design).</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>productId (reference to Product)</li>
                      <li>attributeDefinitionId (reference to AttributeDefinition with scope=PRODUCT)</li>
                      <li>value (the attribute value, e.g., "Cotton")</li>
                    </ul>
                    <p className="mt-2"><strong>Note:</strong> Multiple ProductAttributes can exist for same product+attributeDefinition if isMultiValued=true.</p>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why ninth:</strong> Stores normalized product-level attributes for efficient filtering.
                  </p>
                </div>
              </div>

              {/* Step 10 */}
              <div className="flex items-start gap-3 border-l-4 border-purple-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  10
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">ProductVariants</h3>
                  <p className="mb-2">Create variants for each product (different sizes, colors, etc.).</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>productId (reference to Product)</li>
                      <li>sku (unique across platform)</li>
                      <li>price (selling price)</li>
                      <li>stockQuantity (available inventory)</li>
                      <li>isActive (boolean)</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Clothing Variants:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// For "Classic Cotton T-Shirt" product
{
  productId: "product-123",
  sku: "TSH-COT-BLK-M",
  name: "Black - Medium",
  price: 599.00,
  comparePrice: 799.00,
  stockQuantity: 50,
  isActive: true
}
{
  productId: "product-123",
  sku: "TSH-COT-BLK-L",
  name: "Black - Large",
  price: 599.00,
  stockQuantity: 30,
  isActive: true
}
{
  productId: "product-123",
  sku: "TSH-COT-RED-M",
  name: "Red - Medium",
  price: 599.00,
  stockQuantity: 25,
  isActive: true
}`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Electronics Variants (commented):</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`// For "Premium Smartphone Pro" product
// {
//   productId: "product-456",
//   sku: "PHN-PRO-128GB-BLK",
//   name: "128GB - Black",
//   price: 49999.00,
//   stockQuantity: 100,
//   isActive: true
// }
// {
//   productId: "product-456",
//   sku: "PHN-PRO-256GB-BLK",
//   name: "256GB - Black",
//   price: 59999.00,
//   stockQuantity: 50,
//   isActive: true
// }`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why tenth:</strong> VariantAttributes, VariantImages, and CartItems require a variantId.
                  </p>
                </div>
              </div>

              {/* Step 11 */}
              <div className="flex items-start gap-3 border-l-4 border-purple-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center font-semibold text-purple-700 dark:text-purple-300 text-sm">
                  11
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">VariantAttributes</h3>
                  <p className="mb-2">Assign variant-level attributes (size, color, print).</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>variantId (reference to ProductVariant)</li>
                      <li>attributeDefinitionId (reference to AttributeDefinition with scope=VARIANT)</li>
                      <li>value (the attribute value, e.g., "L" for size, "Blue" for color)</li>
                    </ul>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why eleventh:</strong> Stores normalized variant-level attributes for efficient filtering and search.
                  </p>
                </div>
              </div>

              {/* Step 12 */}
              <div className="flex items-start gap-3 border-l-4 border-orange-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center font-semibold text-orange-700 dark:text-orange-300 text-sm">
                  12
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Images (Unified)</h3>
                  <p className="mb-2">Upload images for products and variants using the unified Image model.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono mb-3">
                    <p className="mb-1"><strong>Image fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>targetType ("product" or "variant")</li>
                      <li>targetId (productId or variantId)</li>
                      <li>s3Key (canonical S3 key)</li>
                      <li>url (CDN URL, computed)</li>
                      <li>isPrimary (boolean - main image)</li>
                      <li>orderIndex (display order)</li>
                      <li>is360View (boolean - 360° view frame)</li>
                      <li>group360Id (groups frames for 360° view)</li>
                      <li>video360Url (alternative: single 360° video)</li>
                      <li>previewVideoUrl (preview video URL)</li>
                      <li>attributeTags (JSON - e.g., {`{"color": ["Blue"]}`})</li>
                    </ul>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded text-xs mb-2">
                    <p className="font-semibold mb-2">Real-life Examples:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold">Product Image:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`{
  targetType: "product",
  targetId: "product-123",
  s3Key: "products/tshirt-1/front.jpg",
  isPrimary: true,
  orderIndex: 0
}`}
                        </pre>
                      </div>
                      <div>
                        <p className="font-semibold">Variant Image with 360° View:</p>
                        <pre className="mt-1 p-2 bg-white dark:bg-slate-900 rounded overflow-x-auto text-xs">
{`{
  targetType: "variant",
  targetId: "variant-456",
  s3Key: "products/tshirt-1/blue-360-frame-01.jpg",
  is360View: true,
  group360Id: "360-group-uuid",
  attributeTags: {"color": ["Blue"]},
  orderIndex: 2
}`}
                        </pre>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Why last:</strong> Images are optional and depend on Products/Variants existing first. The unified Image model supports 360° views, preview videos, and attribute-based image mapping.
                  </p>
                </div>
              </div>

              {/* Step 13 - Optional */}
              <div className="flex items-start gap-3 border-l-4 border-green-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  13
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Inventory (Optional)</h3>
                  <p className="mb-2">Create inventory records for multi-location warehouses.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>variantId (reference to ProductVariant)</li>
                      <li>locationId (warehouse identifier)</li>
                      <li>quantity (total quantity)</li>
                      <li>reservedQuantity (reserved in carts/orders)</li>
                    </ul>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Note:</strong> Inventory is optional. If not created, variants use stockQuantity directly. Multi-location inventory enables warehouse-specific stock tracking.
                  </p>
                </div>
              </div>

              {/* Step 14 - Optional */}
              <div className="flex items-start gap-3 border-l-4 border-green-500 pl-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center font-semibold text-green-700 dark:text-green-300 text-sm">
                  14
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">SupplierProduct (Optional)</h3>
                  <p className="mb-2">Map products/variants to suppliers with cost prices and lead times.</p>
                  <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded text-xs font-mono">
                    <p className="mb-1"><strong>Required fields:</strong></p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>supplierId (reference to Organization)</li>
                      <li>productId (reference to Product)</li>
                      <li>variantId (optional - variant-specific supplier)</li>
                      <li>costPrice (cost price from supplier)</li>
                      <li>leadTimeDays (lead time in days)</li>
                    </ul>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <strong>Note:</strong> SupplierProduct enables multi-supplier scenarios where the same product can be sourced from different suppliers with different cost prices and lead times.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
              <h3 className="font-semibold text-indigo-900 dark:text-indigo-300 mb-2">Summary</h3>
              <div className="text-xs space-y-1">
                <p><strong>Core Sequence (Required):</strong> ProductType → Categories → AttributeDefinitions → AttributeValues → CategoryAttributeDefinition → Organizations → Products → ProductAttributes → ProductVariants → VariantAttributes</p>
                <p><strong>Optional:</strong> Brands (can be created anytime before Products), Images (after Products/Variants), Inventory (after Variants), SupplierProduct (after Products/Variants), Discounts (anytime)</p>
                <p><strong>Key Rule:</strong> Always create parent entities before child entities that reference them via foreign keys.</p>
                <p className="mt-2"><strong>Note:</strong> The unified Image model replaces ProductImage and VariantImage. Use targetType="product" or targetType="variant" with targetId to link images. Supports 360° views, preview videos, and attribute-based image mapping.</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* API Documentation */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 mb-6">
          <Globe className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            API Documentation
          </h2>
        </div>
        <div className="space-y-4">
          {Object.entries(API_ENDPOINTS).map(([category, endpoints]) => (
            <div key={category} className="border border-gray-200 dark:border-slate-700 rounded-lg">
              <button
                onClick={() => toggleApi(category)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                <h3 className="font-semibold text-gray-900 dark:text-white">{category}</h3>
                {expandedApis.has(category) ? (
                  <ChevronDown className="h-5 w-5 text-gray-500" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-gray-500" />
                )}
              </button>
              {expandedApis.has(category) && (
                <div className="border-t border-gray-200 dark:border-slate-700 p-4 space-y-6">
                  {endpoints.map((endpoint, idx) => (
                    <div key={idx} className="pb-6 border-b border-gray-100 dark:border-slate-800 last:border-0 last:pb-0">
                      <div className="flex items-start gap-3 mb-3">
                        <span className={cn(
                          "px-2 py-1 text-xs font-semibold rounded",
                          endpoint.method === 'GET' && "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
                          endpoint.method === 'POST' && "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
                          endpoint.method === 'PUT' && "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
                          endpoint.method === 'PATCH' && "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
                          endpoint.method === 'DELETE' && "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
                        )}>
                          {endpoint.method}
                        </span>
                        <code className="text-sm font-mono text-gray-900 dark:text-white">{endpoint.path}</code>
                        {endpoint.auth && (
                          <span className="px-2 py-1 text-xs bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300 rounded">
                            {endpoint.auth}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{endpoint.description}</p>

                      {endpoint.queryParams && endpoint.queryParams.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Query Parameters</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr className="bg-gray-50 dark:bg-slate-800">
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Name</th>
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Type</th>
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Required</th>
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Description</th>
                                </tr>
                              </thead>
                              <tbody>
                                {endpoint.queryParams.map((param, pIdx) => (
                                  <tr key={pIdx}>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2 font-mono">{param.name}</td>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2">{param.type}</td>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2">{param.required ? 'Yes' : 'No'}</td>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2">{param.description}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {endpoint.requestBody && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Request Body</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr className="bg-gray-50 dark:bg-slate-800">
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Field</th>
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Type</th>
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Required</th>
                                  <th className="border border-gray-200 dark:border-slate-700 px-3 py-2 text-left">Description</th>
                                </tr>
                              </thead>
                              <tbody>
                                {endpoint.requestBody.fields.map((field, fIdx) => (
                                  <tr key={fIdx}>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2 font-mono">{field.name}</td>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2">{field.type}</td>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2">{field.required ? 'Yes' : 'No'}</td>
                                    <td className="border border-gray-200 dark:border-slate-700 px-3 py-2">{field.description}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Response</h4>
                        <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded text-xs">
                          <div className="mb-2">
                            <span className="font-semibold">Status:</span> {endpoint.response.status}
                          </div>
                          <div>
                            <span className="font-semibold">Body:</span>
                            <pre className="mt-1 text-xs overflow-x-auto">{endpoint.response.body}</pre>
                          </div>
                        </div>
                      </div>

                      {endpoint.example && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Example</h4>
                          {endpoint.example.request && (
                            <div className="mb-3">
                              <p className="text-xs font-semibold mb-1">Request:</p>
                              <pre className="p-3 bg-gray-50 dark:bg-slate-800 rounded text-xs overflow-x-auto">
                                {endpoint.example.request}
                              </pre>
                            </div>
                          )}
                          {endpoint.example.response && (
                            <div>
                              <p className="text-xs font-semibold mb-1">Response:</p>
                              <pre className="p-3 bg-gray-50 dark:bg-slate-800 rounded text-xs overflow-x-auto">
                                {endpoint.example.response}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Database Schema */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 mb-6">
          <Database className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Database Schema Explanation
          </h2>
        </div>
        <div className="space-y-4">
          {SCHEMA_SECTIONS.map((section) => (
            <div key={section.title} className="border border-gray-200 dark:border-slate-700 rounded-lg">
              <button
                onClick={() => toggleSchema(section.title)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="text-left">
                  <h3 className="font-semibold text-gray-900 dark:text-white">{section.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{section.description}</p>
                </div>
                {expandedSchemas.has(section.title) ? (
                  <ChevronDown className="h-5 w-5 text-gray-500" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-gray-500" />
                )}
              </button>
              {expandedSchemas.has(section.title) && (
                <div className="border-t border-gray-200 dark:border-slate-700 p-4 space-y-6">
                  {section.models.map((model) => (
                    <div key={model.name} className="border border-gray-200 dark:border-slate-700 rounded-lg p-4 bg-gray-50 dark:bg-slate-800/50">
                      <div className="mb-3">
                        <h4 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                          {model.name}
                        </h4>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{model.description}</p>
                      </div>

                      {/* Fields */}
                      {model.fields && model.fields.length > 0 && (
                        <div className="mb-4">
                          <h5 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Fields</h5>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr className="bg-gray-100 dark:bg-slate-700">
                                  <th className="border border-gray-300 dark:border-slate-600 px-2 py-1.5 text-left font-semibold">Field</th>
                                  <th className="border border-gray-300 dark:border-slate-600 px-2 py-1.5 text-left font-semibold">Type</th>
                                  <th className="border border-gray-300 dark:border-slate-600 px-2 py-1.5 text-left font-semibold">Description</th>
                                </tr>
                              </thead>
                              <tbody>
                                {model.fields.map((field, idx) => (
                                  <tr key={idx} className="hover:bg-gray-100 dark:hover:bg-slate-700">
                                    <td className="border border-gray-300 dark:border-slate-600 px-2 py-1.5 font-mono text-indigo-700 dark:text-indigo-300">
                                      {field.name}
                                    </td>
                                    <td className="border border-gray-300 dark:border-slate-600 px-2 py-1.5 text-gray-700 dark:text-gray-300">
                                      {field.type}
                                    </td>
                                    <td className="border border-gray-300 dark:border-slate-600 px-2 py-1.5 text-gray-600 dark:text-gray-400">
                                      {field.description}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Relations */}
                      {model.relations && model.relations.length > 0 && (
                        <div className="mb-4">
                          <h5 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Relations</h5>
                          <div className="flex flex-wrap gap-2">
                            {model.relations.map((relation, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded font-mono"
                              >
                                {relation}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Indexes */}
                      {model.indexes && model.indexes.length > 0 && (
                        <div>
                          <h5 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Indexes</h5>
                          <div className="flex flex-wrap gap-2">
                            {model.indexes.map((index, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded font-mono"
                              >
                                {index}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <p className="text-sm text-blue-900 dark:text-blue-300">
            <strong>Note:</strong> The complete Prisma schema is available in <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">prisma/schema.prisma</code>.
            All models use UUID primary keys and include <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">createdAt</code> and <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">updatedAt</code> timestamps.
            Soft deletes are supported via <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">deletedAt</code> fields.
          </p>
        </div>
      </section>
    </div>
  );
}

