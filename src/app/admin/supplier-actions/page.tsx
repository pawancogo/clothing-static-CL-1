import {
  Package,
  ShoppingCart,
  RotateCcw,
  DollarSign,
  BarChart3,
  Truck,
  FileText,
  HelpCircle,
  Bell,
  Settings,
  Users,
  LayoutDashboard,
  Plus,
  Edit,
  Trash2,
  Eye,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';

export default function SupplierActionsPage() {
  const actionCategories = [
    {
      title: 'Product Catalog Management',
      icon: Package,
      color: 'blue',
      actions: [
        {
          name: 'Create Products',
          description: 'Add new products to the catalog with variants and images',
          icon: Plus,
          href: '/supplier/products/new',
        },
        {
          name: 'View Products',
          description: 'Browse and search through all supplier products',
          icon: Eye,
          href: '/supplier/products',
        },
        {
          name: 'Edit Products',
          description: 'Update product details, descriptions, and metadata',
          icon: Edit,
          href: '/supplier/products',
        },
        {
          name: 'Delete Products',
          description: 'Remove products from catalog (soft delete)',
          icon: Trash2,
          href: '/supplier/products',
        },
        {
          name: 'Manage Product Variants',
          description: 'Create, edit, and manage product variants (sizes, colors, etc.)',
          icon: Package,
          href: '/supplier/products',
        },
        {
          name: 'Upload Product Images',
          description: 'Add and manage product and variant images',
          icon: Upload,
          href: '/supplier/products',
        },
        {
          name: 'Set Product Status',
          description: 'Control product visibility and approval status',
          icon: Settings,
          href: '/supplier/products',
        },
        {
          name: 'Manage Product Attributes',
          description: 'Configure product attributes and specifications',
          icon: Settings,
          href: '/supplier/products',
        },
      ],
    },
    {
      title: 'Inventory Management',
      icon: Package,
      color: 'green',
      actions: [
        {
          name: 'View Inventory',
          description: 'Monitor stock levels across all products',
          icon: Eye,
          href: '/supplier/inventory',
        },
        {
          name: 'Update Stock Quantities',
          description: 'Adjust inventory levels for variants',
          icon: Edit,
          href: '/supplier/inventory',
        },
        {
          name: 'Track Low Stock',
          description: 'Monitor products that need restocking',
          icon: TrendingUp,
          href: '/supplier/inventory',
        },
        {
          name: 'Inventory Analytics',
          description: 'View inventory reports and trends',
          icon: BarChart3,
          href: '/supplier/inventory',
        },
      ],
    },
    {
      title: 'Order Management',
      icon: ShoppingCart,
      color: 'purple',
      actions: [
        {
          name: 'View Orders',
          description: 'See all orders for supplier products',
          icon: Eye,
          href: '/supplier/orders',
        },
        {
          name: 'Process Orders',
          description: 'Confirm and process pending orders',
          icon: CheckCircle,
          href: '/supplier/orders',
        },
        {
          name: 'Update Order Status',
          description: 'Change order status (processing, shipped, etc.)',
          icon: Edit,
          href: '/supplier/orders',
        },
        {
          name: 'Cancel Orders',
          description: 'Cancel orders when necessary',
          icon: XCircle,
          href: '/supplier/orders',
        },
        {
          name: 'View Order Details',
          description: 'See complete order information and customer details',
          icon: FileText,
          href: '/supplier/orders',
        },
      ],
    },
    {
      title: 'Returns Management',
      icon: RotateCcw,
      color: 'orange',
      actions: [
        {
          name: 'View Returns',
          description: 'See all return requests for supplier products',
          icon: Eye,
          href: '/supplier/returns',
        },
        {
          name: 'Approve Returns',
          description: 'Approve or reject return requests',
          icon: CheckCircle,
          href: '/supplier/returns',
        },
        {
          name: 'Process Returns',
          description: 'Handle return processing and refunds',
          icon: RotateCcw,
          href: '/supplier/returns',
        },
        {
          name: 'Track Return Status',
          description: 'Monitor return processing status',
          icon: Clock,
          href: '/supplier/returns',
        },
      ],
    },
    {
      title: 'Shipping & Logistics',
      icon: Truck,
      color: 'indigo',
      actions: [
        {
          name: 'Manage Shipping',
          description: 'Configure shipping options and rates',
          icon: Truck,
          href: '/supplier/shipping',
        },
        {
          name: 'Update Tracking',
          description: 'Add and update shipment tracking information',
          icon: Edit,
          href: '/supplier/shipping',
        },
        {
          name: 'View Shipping History',
          description: 'See shipping and delivery logs',
          icon: FileText,
          href: '/supplier/shipping',
        },
      ],
    },
    {
      title: 'Financial Management',
      icon: DollarSign,
      color: 'yellow',
      actions: [
        {
          name: 'View Payouts',
          description: 'See payout history and pending payouts',
          icon: Eye,
          href: '/supplier/payouts',
        },
        {
          name: 'View Earnings',
          description: 'Monitor revenue and earnings',
          icon: DollarSign,
          href: '/supplier/payouts',
        },
        {
          name: 'Download Reports',
          description: 'Export financial reports and statements',
          icon: Download,
          href: '/supplier/reports',
        },
        {
          name: 'View Transactions',
          description: 'See all financial transactions',
          icon: FileText,
          href: '/supplier/payouts',
        },
      ],
    },
    {
      title: 'Analytics & Reports',
      icon: BarChart3,
      color: 'teal',
      actions: [
        {
          name: 'View Analytics Dashboard',
          description: 'Access comprehensive analytics and metrics',
          icon: BarChart3,
          href: '/supplier/analytics',
        },
        {
          name: 'Product Performance',
          description: 'Analyze product sales and performance',
          icon: TrendingUp,
          href: '/supplier/analytics',
        },
        {
          name: 'Sales Reports',
          description: 'Generate and view sales reports',
          icon: FileText,
          href: '/supplier/reports',
        },
        {
          name: 'Export Data',
          description: 'Download analytics data and reports',
          icon: Download,
          href: '/supplier/reports',
        },
      ],
    },
    {
      title: 'Support & Communication',
      icon: HelpCircle,
      color: 'red',
      actions: [
        {
          name: 'View Support Tickets',
          description: 'See and manage support tickets',
          icon: Eye,
          href: '/supplier/support',
        },
        {
          name: 'Respond to Tickets',
          description: 'Reply to customer support tickets',
          icon: Edit,
          href: '/supplier/support',
        },
        {
          name: 'View Notifications',
          description: 'See platform notifications and alerts',
          icon: Bell,
          href: '/supplier/notifications',
        },
      ],
    },
    {
      title: 'Account & Settings',
      icon: Settings,
      color: 'gray',
      actions: [
        {
          name: 'View Dashboard',
          description: 'Access supplier dashboard overview',
          icon: LayoutDashboard,
          href: '/supplier',
        },
        {
          name: 'Manage Profile',
          description: 'Update supplier profile and business information',
          icon: Edit,
          href: '/supplier/profile',
        },
        {
          name: 'Team Management',
          description: 'Manage team members and permissions',
          icon: Users,
          href: '/supplier/team',
        },
        {
          name: 'Account Settings',
          description: 'Configure account preferences and settings',
          icon: Settings,
          href: '/supplier/settings',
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
          Supplier Actions & Permissions
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Complete overview of all actions suppliers can perform in the platform
        </p>
      </div>

      <div className="grid gap-6">
        {actionCategories.map((category) => {
          const Icon = category.icon;
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600 border-blue-200',
            green: 'bg-green-50 text-green-600 border-green-200',
            purple: 'bg-purple-50 text-purple-600 border-purple-200',
            orange: 'bg-orange-50 text-orange-600 border-orange-200',
            indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
            teal: 'bg-teal-50 text-teal-600 border-teal-200',
            red: 'bg-red-50 text-red-600 border-red-200',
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
          Suppliers have comprehensive control over their product catalog, inventory, orders, and business operations.
          They can manage their entire business presence on the platform, including products, fulfillment, and financials.
          All actions are scoped to their organization and products.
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
            <p className="mt-1 text-lg font-semibold text-gray-900">Organization-Scoped</p>
          </div>
        </div>
      </div>
    </div>
  );
}


