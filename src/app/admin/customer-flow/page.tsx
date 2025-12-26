import {
  UserPlus,
  Mail,
  CheckCircle,
  ShoppingBag,
  Search,
  Eye,
  ShoppingCart,
  Heart,
  MapPin,
  CreditCard,
  Package,
  Truck,
  RotateCcw,
  Star,
  MessageSquare,
  HelpCircle,
  Settings,
  ArrowRight,
  Clock,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';

export default function CustomerFlowPage() {
  const flowSteps = [
    {
      phase: 'Onboarding',
      icon: UserPlus,
      color: 'blue',
      steps: [
        {
          step: 1,
          title: 'Sign Up',
          description: 'Customer visits registration page and creates account',
          actions: [
            'Fill registration form (name, email, password)',
            'Submit registration request',
            'Account created with emailVerified = null',
          ],
          page: '/auth/register',
          status: 'required',
        },
        {
          step: 2,
          title: 'Email Verification',
          description: 'Verify email address to activate account',
          actions: [
            'Receive verification email with link/code',
            'Click verification link or enter code',
            'Email verified, account activated',
          ],
          page: '/auth/verify',
          status: 'required',
        },
        {
          step: 3,
          title: 'First Login',
          description: 'Login with verified credentials',
          actions: [
            'Select account type: Customer',
            'Enter email and password',
            'Access customer dashboard',
          ],
          page: '/auth/login',
          status: 'required',
        },
      ],
    },
    {
      phase: 'Shopping Experience',
      icon: ShoppingBag,
      color: 'green',
      steps: [
        {
          step: 4,
          title: 'Browse Products',
          description: 'Explore product catalog',
          actions: [
            'View product listings with filters',
            'Search products by name/category',
            'View product details, images, reviews',
            'See product variants (sizes, colors)',
          ],
          page: '/products',
          status: 'optional',
        },
        {
          step: 5,
          title: 'Add to Cart',
          description: 'Add products to shopping cart',
          actions: [
            'Select product variant',
            'Choose quantity',
            'Add to cart (creates CartItem)',
            'View cart with all items',
          ],
          page: '/customer/cart',
          status: 'optional',
        },
        {
          step: 6,
          title: 'Manage Wishlist',
          description: 'Save products for later',
          actions: [
            'Add products to wishlist',
            'View wishlist items',
            'Move wishlist items to cart',
            'Remove from wishlist',
          ],
          page: '/customer/wishlist',
          status: 'optional',
        },
        {
          step: 7,
          title: 'Manage Addresses',
          description: 'Set up shipping addresses',
          actions: [
            'Add new shipping address',
            'Set default address',
            'Edit existing addresses',
            'Delete addresses',
          ],
          page: '/customer/addresses',
          status: 'required-for-checkout',
        },
      ],
    },
    {
      phase: 'Checkout & Order',
      icon: CreditCard,
      color: 'purple',
      steps: [
        {
          step: 8,
          title: 'Checkout Process',
          description: 'Complete purchase',
          actions: [
            'Review cart items and quantities',
            'Select shipping address',
            'Choose payment method (UPI, Card, etc.)',
            'Review order summary (subtotal, tax, shipping)',
            'Place order',
          ],
          page: '/customer/checkout',
          status: 'required',
        },
        {
          step: 9,
          title: 'Order Created',
          description: 'Order is placed and payment initiated',
          actions: [
            'Order created with status: PENDING',
            'Payment record created (status: PENDING)',
            'Cart items cleared for ordered products',
            'Order confirmation shown',
            'Order number generated (ORD-xxx)',
          ],
          page: '/customer/orders',
          status: 'automatic',
        },
        {
          step: 10,
          title: 'Order Processing',
          description: 'Supplier processes the order',
          actions: [
            'Order status: PENDING → CONFIRMED',
            'Payment status: PENDING → PAID',
            'Fulfillment status: PENDING → PROCESSING',
            'Receive order confirmation email',
          ],
          page: '/customer/orders',
          status: 'automatic',
        },
        {
          step: 11,
          title: 'Order Shipped',
          description: 'Order is shipped by supplier',
          actions: [
            'Fulfillment status: PROCESSING → SHIPPED',
            'Tracking information added',
            'Receive shipping notification',
            'Track order delivery status',
          ],
          page: '/customer/orders',
          status: 'automatic',
        },
        {
          step: 12,
          title: 'Order Delivered',
          description: 'Order arrives at customer address',
          actions: [
            'Fulfillment status: SHIPPED → DELIVERED',
            'Order status: CONFIRMED → DELIVERED',
            'Delivery confirmation received',
            'Order marked as complete',
          ],
          page: '/customer/orders',
          status: 'automatic',
        },
      ],
    },
    {
      phase: 'Post-Purchase',
      icon: Star,
      color: 'yellow',
      steps: [
        {
          step: 13,
          title: 'Write Review',
          description: 'Review purchased products',
          actions: [
            'Select delivered order',
            'Rate product (1-5 stars)',
            'Write review title and comment',
            'Upload review images/videos',
            'Mark as verified purchase',
            'Submit review (status: PENDING)',
            'Review moderated and published',
          ],
          page: '/products',
          status: 'optional',
        },
        {
          step: 14,
          title: 'Initiate Return',
          description: 'Return products if needed',
          actions: [
            'Select order to return',
            'Choose items to return',
            'Select return reason',
            'Add return description',
            'Upload return images',
            'Submit return request (status: PENDING)',
          ],
          page: '/customer/returns/new',
          status: 'optional',
        },
        {
          step: 15,
          title: 'Return Processing',
          description: 'Return is processed by supplier',
          actions: [
            'Return status: PENDING → APPROVED/REJECTED',
            'If approved: Return status → PROCESSING',
            'Receive return approval notification',
            'Ship items back (if required)',
            'Return status → COMPLETED',
            'Refund processed (refundStatus: COMPLETED)',
          ],
          page: '/customer/returns',
          status: 'automatic',
        },
      ],
    },
    {
      phase: 'Support & Account',
      icon: HelpCircle,
      color: 'orange',
      steps: [
        {
          step: 16,
          title: 'Create Support Ticket',
          description: 'Get help with issues',
          actions: [
            'Select support category',
            'Choose related order (optional)',
            'Set priority level',
            'Write subject and message',
            'Submit ticket (status: OPEN)',
            'Ticket number generated (SUP-xxx)',
          ],
          page: '/customer/support',
          status: 'optional',
        },
        {
          step: 17,
          title: 'Support Communication',
          description: 'Communicate with support team',
          actions: [
            'View ticket status and messages',
            'Reply to support messages',
            'Upload attachments if needed',
            'Track ticket progress',
            'Ticket resolved (status: CLOSED)',
          ],
          page: '/customer/support',
          status: 'optional',
        },
        {
          step: 18,
          title: 'Account Management',
          description: 'Manage profile and settings',
          actions: [
            'Update profile information',
            'Change password',
            'Manage notification preferences',
            'View account activity',
            'Update account settings',
          ],
          page: '/customer/profile',
          status: 'optional',
        },
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          User Journey
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Complete Customer Flow
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Step-by-step journey from signup to checkout, returns, reviews, and support
        </p>
      </div>

      <div className="space-y-12">
        {flowSteps.map((phase, phaseIndex) => {
          const PhaseIcon = phase.icon;
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600 border-blue-200',
            green: 'bg-green-50 text-green-600 border-green-200',
            purple: 'bg-purple-50 text-purple-600 border-purple-200',
            yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
            orange: 'bg-orange-50 text-orange-600 border-orange-200',
          };

          return (
            <div
              key={phase.phase}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-6 flex items-center gap-3">
                <div
                  className={`rounded-lg border p-3 ${colorClasses[phase.color as keyof typeof colorClasses]}`}
                >
                  <PhaseIcon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {phase.phase}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {phase.steps.length} steps in this phase
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {phase.steps.map((step, stepIndex) => (
                  <div
                    key={step.step}
                    className="relative rounded-xl border border-gray-100 bg-gray-50 p-5"
                  >
                    {/* Step Number Badge */}
                    <div className="absolute -left-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-sm font-bold text-white shadow-lg">
                      {step.step}
                    </div>

                    <div className="ml-6">
                      <div className="mb-3 flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {step.title}
                          </h3>
                          <p className="mt-1 text-sm text-gray-600">
                            {step.description}
                          </p>
                        </div>
                        <span
                          className={`ml-4 rounded-full px-3 py-1 text-xs font-medium ${
                            step.status === 'required'
                              ? 'bg-red-100 text-red-700'
                              : step.status === 'required-for-checkout'
                              ? 'bg-orange-100 text-orange-700'
                              : step.status === 'automatic'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {step.status.replace('-', ' ')}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Actions:
                        </p>
                        <ul className="space-y-1.5">
                          {step.actions.map((action, actionIndex) => (
                            <li
                              key={actionIndex}
                              className="flex items-start gap-2 text-sm text-gray-700"
                            >
                              <ArrowRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
                              <span>{action}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {step.page && (
                        <div className="mt-4">
                          <Link
                            href={step.page}
                            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            View page →
                          </Link>
                        </div>
                      )}
                    </div>

                    {/* Connector Line */}
                    {stepIndex < phase.steps.length - 1 && (
                      <div className="absolute -bottom-6 left-8 h-6 w-0.5 bg-gray-200" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Flow Summary</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total Steps
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {flowSteps.reduce((sum, phase) => sum + phase.steps.length, 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Phases
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {flowSteps.length}
            </p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Required Steps
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {
                flowSteps
                  .flatMap((p) => p.steps)
                  .filter((s) => s.status === 'required').length
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

