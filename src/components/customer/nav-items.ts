import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  User,
  MapPin,
  Heart,
  RotateCcw,
  HelpCircle,
  Settings,
} from 'lucide-react';

export interface CustomerNavItem {
  label: string;
  href: string;
  icon?: React.ElementType;
  badge?: number;
}

export const CUSTOMER_NAV_ITEMS: CustomerNavItem[] = [
  {
    label: 'Dashboard',
    href: '/customer',
    icon: LayoutDashboard,
  },
  {
    label: 'My Cart',
    href: '/customer/cart',
    icon: ShoppingCart,
  },
  {
    label: 'My Orders',
    href: '/customer/orders',
    icon: ShoppingBag,
  },
  {
    label: 'My Profile',
    href: '/customer/profile',
    icon: User,
  },
  {
    label: 'Addresses',
    href: '/customer/addresses',
    icon: MapPin,
  },
  {
    label: 'Wishlist',
    href: '/customer/wishlist',
    icon: Heart,
  },
  {
    label: 'Returns',
    href: '/customer/returns',
    icon: RotateCcw,
  },
  {
    label: 'Support',
    href: '/customer/support',
    icon: HelpCircle,
  },
  {
    label: 'Settings',
    href: '/customer/settings',
    icon: Settings,
  },
];

