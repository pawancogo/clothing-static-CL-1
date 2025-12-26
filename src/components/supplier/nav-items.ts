import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  RotateCcw, 
  HelpCircle, 
  DollarSign, 
  Settings,
  BarChart3,
  Users,
  Truck,
  FileText,
  Bell
} from "lucide-react";

export interface SupplierNavItem {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export interface SupplierNavGroup {
  label: string;
  items: SupplierNavItem[];
}

export const SUPPLIER_NAV_GROUPS: SupplierNavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/supplier", icon: LayoutDashboard },
    ],
  },
  {
    label: "Catalog",
    items: [
      { label: "Products", href: "/supplier/products", icon: Package },
      { label: "Inventory", href: "/supplier/inventory", icon: Package },
      { label: "Analytics", href: "/supplier/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Orders", href: "/supplier/orders", icon: ShoppingCart },
      { label: "Returns", href: "/supplier/returns", icon: RotateCcw },
      { label: "Shipping", href: "/supplier/shipping", icon: Truck },
    ],
  },
  {
    label: "Business",
    items: [
      { label: "Payouts", href: "/supplier/payouts", icon: DollarSign },
      { label: "Reports", href: "/supplier/reports", icon: FileText },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Support Tickets", href: "/supplier/support", icon: HelpCircle },
      { label: "Notifications", href: "/supplier/notifications", icon: Bell },
    ],
  },
  {
    label: "Settings",
    items: [
      { label: "Settings", href: "/supplier/settings", icon: Settings },
      { label: "Team", href: "/supplier/team", icon: Users },
    ],
  },
];

// Flattened list for backward compatibility
export const SUPPLIER_NAV_ITEMS: SupplierNavItem[] = SUPPLIER_NAV_GROUPS.flatMap(
  (group) => group.items
);

