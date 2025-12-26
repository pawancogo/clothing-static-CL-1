import {
  Users,
  ShoppingCart,
  Package,
  RotateCcw,
  Heart,
  MapPin,
  CreditCard,
  MessageSquare,
  Eye,
  Edit,
  Search,
  FileText,
  Star,
  Truck,
  Bell,
  UserCheck,
  XCircle,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';

export default function CustomerActionsPage() {
  const actionCategories = [
    {
      title: 'Customer Account Management',
      icon: Users,
      color: 'blue',
      actions: [
        {
          name: 'View All Customers',
          description: 'See all customer accounts on the platform',
          icon: Eye,
          href: '/admin/users',
        },
        {
          name: 'View Customer Profiles',
          description: 'Access detailed customer profile information',
          icon: Users,
          href: '/admin/users',
        },
        {
          name: 'Edit Customer Information',
          description: 'Update customer account details and preferences',
          icon: Edit,
          href: '/admin/users',
        },
        {
          name: 'Verify Customer Accounts',
          description: 'Manually verify customer email addresses',
          icon: CheckCircle,
          href: '/admin/users',
        },
        {
          name: 'Suspend Customer Accounts',
          description: 'Temporarily suspend customer access',
          icon: XCircle,
          href: '/admin/users',
        },
        {
          name: 'Search Customers',
          description: 'Search for customers by name, email, or ID',
          icon: Search,
          href: '/admin/users',
        },
      ],
    },
    {
      title: 'Customer Orders',
      icon: ShoppingCart,
      color: 'green',
      actions: [
        {
          name: 'View Customer Orders',
          description: 'See all orders placed by customers',
          icon: Eye,
          href: '/admin/orders',
        },
        {
          name: 'View Order History',
          description: 'Access complete order history for any customer',
          icon: FileText,
          href: '/admin/orders',
        },
        {
          name: 'Manage Order Status',
          description: 'Update order status and tracking information',
          icon: Edit,
          href: '/admin/orders',
        },
        {
          name: 'Cancel Customer Orders',
          description: 'Cancel orders on behalf of customers',
          icon: XCircle,
          href: '/admin/orders',
        },
        {
          name: 'View Order Items',
          description: 'See detailed order line items',
          icon: Package,
          href: '/admin/order-items',
        },
        {
          name: 'Process Refunds',
          description: 'Initiate refunds for customer orders',
          icon: CreditCard,
          href: '/admin/orders',
        },
      ],
    },
    {
      title: 'Customer Returns',
      icon: RotateCcw,
      color: 'orange',
      actions: [
        {
          name: 'View Return Requests',
          description: 'See all customer return requests',
          icon: Eye,
          href: '/admin/returns',
        },
        {
          name: 'Approve Returns',
          description: 'Approve or reject customer return requests',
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
          description: 'See items being returned by customers',
          icon: Package,
          href: '/admin/return-items',
        },
        {
          name: 'Track Return Status',
          description: 'Monitor return processing status',
          icon: FileText,
          href: '/admin/return-status-logs',
        },
      ],
    },
    {
      title: 'Customer Shopping Data',
      icon: Heart,
      color: 'pink',
      actions: [
        {
          name: 'View Shopping Carts',
          description: 'See items in customer shopping carts',
          icon: ShoppingCart,
          href: '/admin/cart-items',
        },
        {
          name: 'View Wishlists',
          description: 'See customer wishlist items',
          icon: Heart,
          href: '/admin/wishlist-items',
        },
        {
          name: 'View Browsing History',
          description: 'Access customer product view history',
          icon: Eye,
          href: '/admin/users',
        },
      ],
    },
    {
      title: 'Customer Reviews & Ratings',
      icon: Star,
      color: 'yellow',
      actions: [
        {
          name: 'View Customer Reviews',
          description: 'See all reviews submitted by customers',
          icon: Eye,
          href: '/admin/reviews',
        },
        {
          name: 'Moderate Reviews',
          description: 'Approve, reject, or edit customer reviews',
          icon: Edit,
          href: '/admin/reviews',
        },
        {
          name: 'Remove Reviews',
          description: 'Delete inappropriate or spam reviews',
          icon: XCircle,
          href: '/admin/reviews',
        },
      ],
    },
    {
      title: 'Customer Support',
      icon: MessageSquare,
      color: 'teal',
      actions: [
        {
          name: 'View Support Tickets',
          description: 'See all support tickets from customers',
          icon: Eye,
          href: '/admin/support',
        },
        {
          name: 'Respond to Tickets',
          description: 'Reply to customer support inquiries',
          icon: MessageSquare,
          href: '/admin/support',
        },
        {
          name: 'Resolve Tickets',
          description: 'Close and resolve customer support tickets',
          icon: CheckCircle,
          href: '/admin/support',
        },
        {
          name: 'View Ticket Messages',
          description: 'See all messages in support conversations',
          icon: FileText,
          href: '/admin/ticket-messages',
        },
        {
          name: 'Assign Support Tickets',
          description: 'Assign tickets to support staff members',
          icon: UserCheck,
          href: '/admin/support',
        },
      ],
    },
    {
      title: 'Customer Addresses & Shipping',
      icon: MapPin,
      color: 'purple',
      actions: [
        {
          name: 'View Shipping Addresses',
          description: 'See all customer shipping addresses',
          icon: MapPin,
          href: '/admin/shipping-addresses',
        },
        {
          name: 'Edit Addresses',
          description: 'Update customer shipping addresses',
          icon: Edit,
          href: '/admin/shipping-addresses',
        },
        {
          name: 'View Delivery History',
          description: 'Track delivery history for customers',
          icon: Truck,
          href: '/admin/delivery-logs',
        },
      ],
    },
    {
      title: 'Customer Payments',
      icon: CreditCard,
      color: 'indigo',
      actions: [
        {
          name: 'View Payment History',
          description: 'See all payment transactions for customers',
          icon: Eye,
          href: '/admin/payments',
        },
        {
          name: 'View Transactions',
          description: 'Access detailed transaction records',
          icon: CreditCard,
          href: '/admin/transactions',
        },
        {
          name: 'Process Refunds',
          description: 'Initiate refunds for customer payments',
          icon: RotateCcw,
          href: '/admin/transactions',
        },
        {
          name: 'View Payment Methods',
          description: 'See saved payment methods',
          icon: CreditCard,
          href: '/admin/payments',
        },
      ],
    },
    {
      title: 'Customer Notifications',
      icon: Bell,
      color: 'gray',
      actions: [
        {
          name: 'View Notifications',
          description: 'See notifications sent to customers',
          icon: Bell,
          href: '/admin/notifications',
        },
        {
          name: 'Send Notifications',
          description: 'Send notifications to specific customers',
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
          Customer Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Customer Actions & Management
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Complete overview of all customer-related actions administrators can perform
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
          Administrators have comprehensive access to manage all aspects of customer accounts, orders, returns, reviews, support, and shopping behavior. Admins can view customer data, modify account information, process orders and returns, respond to support tickets, and monitor customer activity across the platform.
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
              Focus Area
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-900">Customer Management</p>
          </div>
        </div>
      </div>
    </div>
  );
}

