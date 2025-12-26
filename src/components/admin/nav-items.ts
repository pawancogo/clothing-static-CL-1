export interface AdminNavItem {
  label: string;
  href: string;
  permission?: {
    resource: string;
    action: string;
  };
  roles?: string[]; // If specified, only show for these roles (admin always sees all)
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
  permission?: {
    resource: string;
    action: string;
  };
  roles?: string[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin" },
      { label: "Analytics", href: "/admin/analytics" },
      { label: "Notifications", href: "/admin/notifications" },
    ],
  },
  {
    label: "User Management",
    items: [
      { 
        label: "Admins", 
        href: "/admin/admins",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Users", 
        href: "/admin/users",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Suppliers", 
        href: "/admin/suppliers",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Organizations", 
        href: "/admin/organizations",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Organization Users", 
        href: "/admin/organization-users",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Roles", 
        href: "/admin/roles",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Permissions", 
        href: "/admin/permissions",
        permission: { resource: "user", action: "read" },
      },
    ],
    permission: { resource: "user", action: "read" },
  },
  {
    label: "Catalog Configuration",
    items: [
      { 
        label: "Product Types", 
        href: "/admin/product-types",
        permission: { resource: "product", action: "read" },
      },
      { 
        label: "Attribute Definitions", 
        href: "/admin/attributes",
        permission: { resource: "product", action: "read" },
      },
    ],
    permission: { resource: "product", action: "read" },
  },
  {
    label: "Catalog",
    items: [
      { 
        label: "Products", 
        href: "/admin/products",
        permission: { resource: "product", action: "read" },
      },
      { 
        label: "Categories", 
        href: "/admin/categories",
        permission: { resource: "product", action: "read" },
      },
      { 
        label: "Brands", 
        href: "/admin/brands",
        permission: { resource: "product", action: "read" },
      },
      { 
        label: "Product Variants", 
        href: "/admin/product-variants",
        permission: { resource: "product", action: "read" },
      },
      { 
        label: "Product Images", 
        href: "/admin/product-images",
        permission: { resource: "product", action: "read" },
      },
      { 
        label: "Variant Images", 
        href: "/admin/variant-images",
        permission: { resource: "product", action: "read" },
      },
    ],
    permission: { resource: "product", action: "read" },
  },
  {
    label: "Experience",
    items: [
      {
        label: "Hero Slides",
        href: "/admin/hero-slides",
      },
    ],
  },
  {
    label: "Orders",
    items: [
      { 
        label: "Orders", 
        href: "/admin/orders",
        permission: { resource: "order", action: "read" },
      },
      { 
        label: "Order Items", 
        href: "/admin/order-items",
        permission: { resource: "order", action: "read" },
      },
      { 
        label: "Payments", 
        href: "/admin/payments",
        permission: { resource: "order", action: "read" },
      },
      { 
        label: "Shipping Addresses", 
        href: "/admin/shipping-addresses",
        permission: { resource: "order", action: "read" },
      },
      { 
        label: "Delivery Logs", 
        href: "/admin/delivery-logs",
        permission: { resource: "order", action: "read" },
      },
      { 
        label: "Delivery Charges", 
        href: "/admin/delivery-charges",
        permission: { resource: "order", action: "read" },
      },
    ],
    permission: { resource: "order", action: "read" },
  },
  {
    label: "Returns",
    items: [
      { 
        label: "Returns", 
        href: "/admin/returns",
        permission: { resource: "return", action: "read" },
      },
      { 
        label: "Return Items", 
        href: "/admin/return-items",
        permission: { resource: "return", action: "read" },
      },
      { 
        label: "Return Images", 
        href: "/admin/return-images",
        permission: { resource: "return", action: "read" },
      },
      { 
        label: "Return Status Logs", 
        href: "/admin/return-status-logs",
        permission: { resource: "return", action: "read" },
      },
    ],
    permission: { resource: "return", action: "read" },
  },
  {
    label: "Support",
    items: [
      { 
        label: "Support Tickets", 
        href: "/admin/support",
        permission: { resource: "support", action: "read" },
      },
      { 
        label: "Ticket Messages", 
        href: "/admin/ticket-messages",
        permission: { resource: "support", action: "read" },
      },
      { 
        label: "Ticket Attachments", 
        href: "/admin/ticket-attachments",
        permission: { resource: "support", action: "read" },
      },
    ],
    permission: { resource: "support", action: "read" },
  },
  {
    label: "Finance",
    items: [
      { 
        label: "Supplier Payouts", 
        href: "/admin/supplier-payouts",
        permission: { resource: "payout", action: "read" },
      },
      { 
        label: "Transactions", 
        href: "/admin/transactions",
        permission: { resource: "payout", action: "read" },
      },
      { 
        label: "Commission Settings", 
        href: "/admin/commission-settings",
        permission: { resource: "payout", action: "read" },
      },
    ],
    permission: { resource: "payout", action: "read" },
  },
  {
    label: "Shopping",
    items: [
      { 
        label: "Cart Items", 
        href: "/admin/cart-items",
        permission: { resource: "user", action: "read" },
      },
      { 
        label: "Wishlist Items", 
        href: "/admin/wishlist-items",
        permission: { resource: "user", action: "read" },
      },
    ],
    permission: { resource: "user", action: "read" },
  },
  {
    label: "System",
    items: [
      { 
        label: "System Health", 
        href: "/admin/system-health",
      },
      { 
        label: "Audit Logs", 
        href: "/admin/audit-logs",
      },
      { 
        label: "File Uploads", 
        href: "/admin/file-uploads",
      },
      { 
        label: "Verification Tokens", 
        href: "/admin/verification-tokens",
      },
    ],
  },
  {
    label: "Settings",
    items: [
      { label: "Settings", href: "/admin/settings" },
      { label: "Documentation", href: "/admin/documentation" },
      { label: "Customer Actions", href: "/admin/customer-actions" },
      { label: "Supplier Actions", href: "/admin/supplier-actions" },
      { label: "Admin Actions", href: "/admin/admin-actions" },
      { label: "Customer Flow", href: "/admin/customer-flow" },
      { label: "Supplier Flow", href: "/admin/supplier-flow" },
      { label: "Admin Flow", href: "/admin/admin-flow" },
    ],
  },
];

// Flattened list for backward compatibility
export const ADMIN_NAV_ITEMS: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap(
  (group) => group.items
);
