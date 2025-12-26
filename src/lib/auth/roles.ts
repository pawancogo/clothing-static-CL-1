const SUPPLIER_ROLES = [
  "supplier-owner",
  "catalog-manager",
  "order-manager",
  "support-manager",
  "finance-manager",
] as const;

const ADMIN_ROLE_SLUGS = [
  "Superadmin",
  "admin-ops",
  "admin-support",
  "admin-finance",
  "admin-readonly",
] as const;

type SupplierRole = (typeof SUPPLIER_ROLES)[number];
export type AdminRole = (typeof ADMIN_ROLE_SLUGS)[number];

const ADMIN_ROLE_METADATA: Record<AdminRole, { label: string; description: string }> = {
  "Superadmin": {
    label: "Super Admin",
    description: "Full platform access across every module",
  },
  "admin-ops": {
    label: "Operations Admin",
    description: "Manage catalog, orders, returns, and suppliers",
  },
  "admin-support": {
    label: "Support Admin",
    description: "Handle support tickets and customer escalations",
  },
  "admin-finance": {
    label: "Finance Admin",
    description: "Manage payouts, invoices, and financial data",
  },
  "admin-readonly": {
    label: "Read-only Admin",
    description: "View dashboards and reports without edit access",
  },
};

export const ADMIN_ROLE_OPTIONS = ADMIN_ROLE_SLUGS.map((slug) => ({
  slug,
  label: ADMIN_ROLE_METADATA[slug].label,
  description: ADMIN_ROLE_METADATA[slug].description,
}));

export function isAdminRole(role: string | undefined): role is AdminRole {
  if (!role) return false;
  return ADMIN_ROLE_SLUGS.includes(role as AdminRole);
}

export function isSupplierRole(role: string | undefined): role is SupplierRole {
  if (!role) return false;
  return SUPPLIER_ROLES.includes(role as SupplierRole);
}

export function userHasAdminRole(roles?: string[] | null): boolean {
  return Array.isArray(roles) && roles.some(isAdminRole);
}

export function userHasSupplierRole(roles?: string[] | null): boolean {
  return Array.isArray(roles) && roles.some(isSupplierRole);
}

export function getDefaultRedirectForRoles(roles?: string[] | null): string {
  if (userHasAdminRole(roles)) {
    return "/admin";
  }

  if (userHasSupplierRole(roles)) {
    return "/supplier";
  }

  return "/";
}

export { SUPPLIER_ROLES, ADMIN_ROLE_SLUGS };

