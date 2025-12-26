import {
  Users,
  Package,
  ShoppingCart,
  RotateCcw,
  DollarSign,
  HelpCircle,
  Settings,
  LayoutDashboard,
  BarChart3,
  Bell,
  FileText,
  Shield,
  Eye,
  Edit,
  Trash2,
  Plus,
  CheckCircle,
  XCircle,
  Search,
  Download,
  Upload,
  TrendingUp,
  AlertTriangle,
  Database,
  Key,
  Lock,
  UserCheck,
  Building2,
  CreditCard,
  Truck,
  MessageSquare,
  Image,
  Tag,
  Award,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminActionsPage() {
  const actionCategories = [
    {
      title: 'User Management',
      icon: Users,
      color: 'blue',
      actions: [
        {
          name: 'View All Users',
          description: 'See all platform users (customers, suppliers, admins)',
          icon: Eye,
          href: '/admin/users',
        },
        {
          name: 'View Admins',
          description: 'Manage admin users and their roles',
          icon: Shield,
          href: '/admin/admins',
        },
        {
          name: 'View Suppliers',
          description: 'See all supplier organizations and users',
          icon: Building2,
          href: '/admin/suppliers',
        },
        {
          name: 'Create Users',
          description: 'Create new user accounts',
          icon: Plus,
          href: '/admin/users/new',
        },
        {
          name: 'Edit Users',
          description: 'Update user information and details',
          icon: Edit,
          href: '/admin/users',
        },
        {
          name: 'Delete Users',
          description: 'Remove users from the platform',
          icon: Trash2,
          href: '/admin/users',
        },
        {
          name: 'Manage Organizations',
          description: 'View and manage supplier organizations',
          icon: Building2,
          href: '/admin/organizations',
        },
        {
          name: 'Approve Suppliers',
          description: 'Approve or reject supplier onboarding requests',
          icon: CheckCircle,
          href: '/admin/suppliers',
        },
        {
          name: 'Manage Organization Users',
          description: 'View users within organizations',
          icon: Users,
          href: '/admin/organization-users',
        },
        {
          name: 'Invite Admins',
          description: 'Send admin invitation emails',
          icon: UserCheck,
          href: '/admin/admins/invite',
        },
      ],
    },
    {
      title: 'Role & Permission Management',
      icon: Shield,
      color: 'purple',
      actions: [
        {
          name: 'View Roles',
          description: 'See all platform roles and their definitions',
          icon: Eye,
          href: '/admin/roles',
        },
        {
          name: 'Create Roles',
          description: 'Define new roles with specific permissions',
          icon: Plus,
          href: '/admin/roles',
        },
        {
          name: 'Edit Roles',
          description: 'Modify role permissions and settings',
          icon: Edit,
          href: '/admin/roles',
        },
        {
          name: 'Delete Roles',
          description: 'Remove roles from the system',
          icon: Trash2,
          href: '/admin/roles',
        },
        {
          name: 'Manage Permissions',
          description: 'Configure resource permissions and actions',
          icon: Lock,
          href: '/admin/permissions',
        },
        {
          name: 'Assign Roles',
          description: 'Assign roles to users and organizations',
          icon: UserCheck,
          href: '/admin/users',
        },
      ],
    },
    {
      title: 'Catalog Management',
      icon: Package,
      color: 'green',
      actions: [
        {
          name: 'View All Products',
          description: 'See all products across all suppliers',
          icon: Eye,
          href: '/admin/products',
        },
        {
          name: 'Approve Products',
          description: 'Approve or reject product submissions',
          icon: CheckCircle,
          href: '/admin/products',
        },
        {
          name: 'Edit Products',
          description: 'Modify any product in the catalog',
          icon: Edit,
          href: '/admin/products',
        },
        {
          name: 'Delete Products',
          description: 'Remove products from the platform',
          icon: Trash2,
          href: '/admin/products',
        },
        {
          name: 'Bulk Product Operations',
          description: 'Perform bulk actions on multiple products',
          icon: Upload,
          href: '/admin/products',
        },
        {
          name: 'Manage Categories',
          description: 'Create, edit, and organize product categories',
          icon: Tag,
          href: '/admin/categories',
        },
        {
          name: 'Manage Brands',
          description: 'Add and manage product brands',
          icon: Award,
          href: '/admin/brands',
        },
        {
          name: 'Manage Product Variants',
          description: 'View and edit product variants',
          icon: Package,
          href: '/admin/product-variants',
        },
        {
          name: 'Manage Product Images',
          description: 'View and manage product images',
          icon: Image,
          href: '/admin/product-images',
        },
        {
          name: 'Manage Variant Images',
          description: 'View and manage variant-specific images',
          icon: Image,
          href: '/admin/variant-images',
        },
      ],
    },
    {
      title: 'Order Management',
      icon: ShoppingCart,
      color: 'orange',
      actions: [
        {
          name: 'View All Orders',
          description: 'See all orders across the platform',
          icon: Eye,
          href: '/admin/orders',
        },
        {
          name: 'View Order Details',
          description: 'See complete order information',
          icon: FileText,
          href: '/admin/orders',
        },
        {
          name: 'Manage Order Status',
          description: 'Update order status and tracking',
          icon: Edit,
          href: '/admin/orders',
        },
        {
          name: 'Cancel Orders',
          description: 'Cancel any order on the platform',
          icon: XCircle,
          href: '/admin/orders',
        },
        {
          name: 'View Order Items',
          description: 'See individual order line items',
          icon: ShoppingCart,
          href: '/admin/order-items',
        },
        {
          name: 'Manage Payments',
          description: 'View and manage payment records',
          icon: CreditCard,
          href: '/admin/payments',
        },
        {
          name: 'View Shipping Addresses',
          description: 'See customer shipping addresses',
          icon: Truck,
          href: '/admin/shipping-addresses',
        },
        {
          name: 'View Delivery Logs',
          description: 'Track delivery history and logs',
          icon: FileText,
          href: '/admin/delivery-logs',
        },
        {
          name: 'Manage Delivery Charges',
          description: 'Configure delivery charge settings',
          icon: Settings,
          href: '/admin/delivery-charges',
        },
      ],
    },
    {
      title: 'Returns Management',
      icon: RotateCcw,
      color: 'red',
      actions: [
        {
          name: 'View All Returns',
          description: 'See all return requests across the platform',
          icon: Eye,
          href: '/admin/returns',
        },
        {
          name: 'Approve Returns',
          description: 'Approve or reject return requests',
          icon: CheckCircle,
          href: '/admin/returns',
        },
        {
          name: 'Process Returns',
          description: 'Handle return processing and refunds',
          icon: RotateCcw,
          href: '/admin/returns',
        },
        {
          name: 'View Return Items',
          description: 'See items being returned',
          icon: Package,
          href: '/admin/return-items',
        },
        {
          name: 'View Return Images',
          description: 'See images submitted with returns',
          icon: Image,
          href: '/admin/return-images',
        },
        {
          name: 'View Return Status Logs',
          description: 'Track return processing history',
          icon: FileText,
          href: '/admin/return-status-logs',
        },
      ],
    },
    {
      title: 'Support Management',
      icon: HelpCircle,
      color: 'teal',
      actions: [
        {
          name: 'View All Support Tickets',
          description: 'See all customer and supplier support tickets',
          icon: Eye,
          href: '/admin/support',
        },
        {
          name: 'Respond to Tickets',
          description: 'Reply to support tickets',
          icon: MessageSquare,
          href: '/admin/support',
        },
        {
          name: 'Resolve Tickets',
          description: 'Close and resolve support tickets',
          icon: CheckCircle,
          href: '/admin/support',
        },
        {
          name: 'View Ticket Messages',
          description: 'See all messages in support threads',
          icon: MessageSquare,
          href: '/admin/ticket-messages',
        },
        {
          name: 'View Ticket Attachments',
          description: 'Access files attached to tickets',
          icon: FileText,
          href: '/admin/ticket-attachments',
        },
        {
          name: 'Assign Tickets',
          description: 'Assign tickets to support staff',
          icon: UserCheck,
          href: '/admin/support',
        },
      ],
    },
    {
      title: 'Financial Management',
      icon: DollarSign,
      color: 'yellow',
      actions: [
        {
          name: 'View Supplier Payouts',
          description: 'See all supplier payout requests and history',
          icon: Eye,
          href: '/admin/supplier-payouts',
        },
        {
          name: 'Approve Payouts',
          description: 'Approve or reject supplier payout requests',
          icon: CheckCircle,
          href: '/admin/supplier-payouts',
        },
        {
          name: 'Process Payouts',
          description: 'Execute supplier payouts',
          icon: DollarSign,
          href: '/admin/supplier-payouts',
        },
        {
          name: 'View Transactions',
          description: 'See all financial transactions',
          icon: CreditCard,
          href: '/admin/transactions',
        },
        {
          name: 'Manage Commission Settings',
          description: 'Configure platform commission rates',
          icon: Settings,
          href: '/admin/commission-settings',
        },
        {
          name: 'Financial Reports',
          description: 'Generate and view financial reports',
          icon: FileText,
          href: '/admin/finance',
        },
      ],
    },
    {
      title: 'Shopping Data',
      icon: ShoppingCart,
      color: 'pink',
      actions: [
        {
          name: 'View Cart Items',
          description: 'See all customer shopping carts',
          icon: Eye,
          href: '/admin/cart-items',
        },
        {
          name: 'View Wishlist Items',
          description: 'See all customer wishlists',
          icon: Eye,
          href: '/admin/wishlist-items',
        },
      ],
    },
    {
      title: 'Analytics & Reporting',
      icon: BarChart3,
      color: 'indigo',
      actions: [
        {
          name: 'View Analytics Dashboard',
          description: 'Access comprehensive platform analytics',
          icon: BarChart3,
          href: '/admin/analytics',
        },
        {
          name: 'View Platform Metrics',
          description: 'See key performance indicators',
          icon: TrendingUp,
          href: '/admin/analytics',
        },
        {
          name: 'Generate Reports',
          description: 'Create custom reports and exports',
          icon: FileText,
          href: '/admin/analytics',
        },
        {
          name: 'Export Data',
          description: 'Download platform data and reports',
          icon: Download,
          href: '/admin/analytics',
        },
      ],
    },
    {
      title: 'System Administration',
      icon: Settings,
      color: 'gray',
      actions: [
        {
          name: 'View System Health',
          description: 'Monitor platform health and performance',
          icon: AlertTriangle,
          href: '/admin/system-health',
        },
        {
          name: 'View Audit Logs',
          description: 'See all system audit and activity logs',
          icon: FileText,
          href: '/admin/audit-logs',
        },
        {
          name: 'Manage File Uploads',
          description: 'View and manage uploaded files',
          icon: Upload,
          href: '/admin/file-uploads',
        },
        {
          name: 'View Verification Tokens',
          description: 'See email verification tokens',
          icon: Key,
          href: '/admin/verification-tokens',
        },
        {
          name: 'Platform Settings',
          description: 'Configure global platform settings',
          icon: Settings,
          href: '/admin/settings',
        },
        {
          name: 'View Notifications',
          description: 'See platform-wide notifications',
          icon: Bell,
          href: '/admin/notifications',
        },
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Role Capabilities
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Admin Actions & Permissions
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Complete overview of all actions administrators can perform in the platform
        </p>
      </div>

      <div className="grid gap-6">
        {actionCategories.map((category) => {
          const Icon = category.icon;
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600 border-blue-200',
            purple: 'bg-purple-50 text-purple-600 border-purple-200',
            green: 'bg-green-50 text-green-600 border-green-200',
            orange: 'bg-orange-50 text-orange-600 border-orange-200',
            red: 'bg-red-50 text-red-600 border-red-200',
            teal: 'bg-teal-50 text-teal-600 border-teal-200',
            yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
            pink: 'bg-pink-50 text-pink-600 border-pink-200',
            indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            gray: 'bg-gray-50 text-gray-600 border-gray-200',
          };

          return (
            <div
              key={category.title}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-6 flex items-center gap-3">
                <div
                  className={`rounded-lg border p-2 ${colorClasses[category.color as keyof typeof colorClasses]}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {category.title}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {category.actions.length} available actions
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {category.actions.map((action) => {
                  const ActionIcon = action.icon;
                  return (
                    <div
                      key={action.name}
                      className="rounded-xl border border-gray-100 bg-gray-50 p-4 transition hover:border-gray-200 hover:bg-gray-100"
                    >
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-white p-2 shadow-sm">
                          <ActionIcon className="h-4 w-4 text-gray-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-semibold text-gray-900">
                            {action.name}
                          </h3>
                          <p className="mt-1 text-xs text-gray-600">
                            {action.description}
                          </p>
                          {action.href && (
                            <Link
                              href={action.href}
                              className="mt-2 inline-flex items-center text-xs font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              View page →
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Summary</h2>
        <p className="mt-2 text-sm text-gray-600">
          Administrators have full platform access and can manage all aspects of the marketplace including users,
          products, orders, returns, support, finances, and system configuration. Admins can view and modify data
          across all organizations and have access to system-wide analytics and reporting.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total Actions
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {actionCategories.reduce((sum, cat) => sum + cat.actions.length, 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Categories
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {actionCategories.length}
            </p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Access Level
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-900">Platform-Wide</p>
          </div>
        </div>
      </div>
    </div>
  );
}


