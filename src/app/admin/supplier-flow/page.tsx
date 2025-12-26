import {
  UserPlus,
  Mail,
  CheckCircle,
  Clock,
  Package,
  Edit,
  Upload,
  ShoppingCart,
  RotateCcw,
  Truck,
  DollarSign,
  BarChart3,
  Users,
  HelpCircle,
  Settings,
  ArrowRight,
  XCircle,
  Shield,
} from 'lucide-react';
import Link from 'next/link';

export default function SupplierFlowPage() {
  const flowSteps = [
    {
      phase: 'Onboarding & Approval',
      icon: UserPlus,
      color: 'blue',
      steps: [
        {
          step: 1,
          title: 'Supplier Registration',
          description: 'Supplier submits onboarding application',
          actions: [
            'Fill organization details (name, slug, description)',
            'Provide business information (address, tax ID, GST)',
            'Enter owner details (name, email, phone, password)',
            'Submit onboarding request',
            'Organization created with status: PENDING',
            'onboardingStatus: PENDING',
          ],
          page: '/auth/register',
          status: 'required',
        },
        {
          step: 2,
          title: 'Email Verification',
          description: 'Owner verifies email address',
          actions: [
            'Receive verification email with link/code',
            'Click verification link or enter code',
            'Owner email verified',
            'Can login but limited access until approval',
          ],
          page: '/auth/verify',
          status: 'required',
        },
        {
          step: 3,
          title: 'Admin Review',
          description: 'Admin reviews supplier application',
          actions: [
            'Admin views supplier in pending list',
            'Reviews organization details and documents',
            'Checks business information',
            'Decides to approve or reject',
          ],
          page: '/admin/suppliers',
          status: 'admin-action',
        },
        {
          step: 4,
          title: 'Admin Approval',
          description: 'Admin approves supplier account',
          actions: [
            'Admin clicks "Approve Supplier"',
            'Organization status: PENDING → ACTIVE',
            'onboardingStatus: PENDING → APPROVED',
            'verifiedBy and verifiedAt recorded',
            'Approval email sent to owner',
            'Supplier can now add products',
          ],
          page: '/admin/suppliers',
          status: 'admin-action',
        },
      ],
    },
    {
      phase: 'Product Catalog Setup',
      icon: Package,
      color: 'green',
      steps: [
        {
          step: 5,
          title: 'Create Product',
          description: 'Add new product to catalog',
          actions: [
            'Navigate to Products → Add Product',
            'Fill product details (name, slug, description)',
            'Select category and brand',
            'Add product attributes',
            'Set product status (DRAFT/PENDING_APPROVAL)',
            'Submit product',
          ],
          page: '/supplier/products/new',
          status: 'required',
        },
        {
          step: 6,
          title: 'Add Product Variants',
          description: 'Create variants for the product',
          actions: [
            'Add variant details (SKU, name)',
            'Set pricing (price, comparePrice, costPrice)',
            'Set stock quantity',
            'Add variant attributes (size, color, etc.)',
            'Configure weight and barcode',
            'Save variants',
          ],
          page: '/supplier/products',
          status: 'required',
        },
        {
          step: 7,
          title: 'Upload Product Images',
          description: 'Add images for products and variants',
          actions: [
            'Upload product images',
            'Set primary image',
            'Add variant-specific images',
            'Order images for display',
            'Add alt text for accessibility',
          ],
          page: '/supplier/products',
          status: 'required',
        },
        {
          step: 8,
          title: 'Product Approval',
          description: 'Admin reviews and approves product',
          actions: [
            'Product status: PENDING_APPROVAL',
            'Admin reviews product details',
            'Admin approves or rejects',
            'If approved: status → APPROVED, visible to customers',
            'If rejected: status → REJECTED, supplier notified',
          ],
          page: '/admin/products',
          status: 'admin-action',
        },
        {
          step: 9,
          title: 'Manage Inventory',
          description: 'Track and update stock levels',
          actions: [
            'View inventory dashboard',
            'Monitor stock levels across variants',
            'Update stock quantities',
            'Set low stock alerts',
            'Track inventory analytics',
          ],
          page: '/supplier/inventory',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'Order Management',
      icon: ShoppingCart,
      color: 'purple',
      steps: [
        {
          step: 10,
          title: 'Receive Order',
          description: 'Customer places order for supplier products',
          actions: [
            'Order created with status: PENDING',
            'Receive order notification',
            'View order in Orders dashboard',
            'See order details (items, customer, address)',
          ],
          page: '/supplier/orders',
          status: 'automatic',
        },
        {
          step: 11,
          title: 'Confirm Order',
          description: 'Supplier confirms and processes order',
          actions: [
            'Review order items and quantities',
            'Check inventory availability',
            'Confirm order (status: PENDING → CONFIRMED)',
            'Update payment status if paid',
          ],
          page: '/supplier/orders',
          status: 'required',
        },
        {
          step: 12,
          title: 'Process Order',
          description: 'Prepare order for shipping',
          actions: [
            'Fulfillment status: PENDING → PROCESSING',
            'Pick items from inventory',
            'Update stock quantities',
            'Package order',
            'Prepare shipping label',
          ],
          page: '/supplier/orders',
          status: 'required',
        },
        {
          step: 13,
          title: 'Ship Order',
          description: 'Mark order as shipped',
          actions: [
            'Fulfillment status: PROCESSING → SHIPPED',
            'Add tracking number',
            'Update shipping details',
            'Customer notified of shipment',
            'Order status updated',
          ],
          page: '/supplier/orders',
          status: 'required',
        },
        {
          step: 14,
          title: 'Order Delivered',
          description: 'Order reaches customer',
          actions: [
            'Fulfillment status: SHIPPED → DELIVERED',
            'Order marked as complete',
            'Customer can now review/return',
          ],
          page: '/supplier/orders',
          status: 'automatic',
        },
      ],
    },
    {
      phase: 'Returns Management',
      icon: RotateCcw,
      color: 'orange',
      steps: [
        {
          step: 15,
          title: 'Receive Return Request',
          description: 'Customer initiates return',
          actions: [
            'Return created with status: PENDING',
            'Receive return notification',
            'View return details (items, reason, images)',
            'Review return request',
          ],
          page: '/supplier/returns',
          status: 'automatic',
        },
        {
          step: 16,
          title: 'Approve/Reject Return',
          description: 'Supplier reviews return request',
          actions: [
            'Review return reason and items',
            'Check return eligibility',
            'Approve: status → APPROVED',
            'Reject: status → REJECTED (with reason)',
            'Customer notified of decision',
          ],
          page: '/supplier/returns',
          status: 'required',
        },
        {
          step: 17,
          title: 'Process Return',
          description: 'Handle approved returns',
          actions: [
            'Return status: APPROVED → PROCESSING',
            'Receive returned items',
            'Inspect returned products',
            'Update inventory if items restocked',
            'Process refund',
            'Return status → COMPLETED',
          ],
          page: '/supplier/returns',
          status: 'required',
        },
      ],
    },
    {
      phase: 'Financial Management',
      icon: DollarSign,
      color: 'yellow',
      steps: [
        {
          step: 18,
          title: 'Track Earnings',
          description: 'Monitor revenue and sales',
          actions: [
            'View earnings dashboard',
            'See total revenue',
            'Track commission deductions',
            'View sales analytics',
          ],
          page: '/supplier/payouts',
          status: 'ongoing',
        },
        {
          step: 19,
          title: 'Request Payout',
          description: 'Request payment from platform',
          actions: [
            'Check available balance',
            'Submit payout request',
            'Payout status: PENDING',
            'Admin reviews payout request',
          ],
          page: '/supplier/payouts',
          status: 'optional',
        },
        {
          step: 20,
          title: 'Receive Payout',
          description: 'Payout processed by admin',
          actions: [
            'Admin approves payout',
            'Payout status: PENDING → PROCESSING',
            'Payment processed',
            'Payout status → COMPLETED',
            'Receive payment confirmation',
          ],
          page: '/supplier/payouts',
          status: 'admin-action',
        },
      ],
    },
    {
      phase: 'Analytics & Optimization',
      icon: BarChart3,
      color: 'teal',
      steps: [
        {
          step: 21,
          title: 'View Analytics',
          description: 'Analyze business performance',
          actions: [
            'Access analytics dashboard',
            'View sales metrics',
            'Analyze product performance',
            'Track order trends',
            'Monitor inventory turnover',
          ],
          page: '/supplier/analytics',
          status: 'ongoing',
        },
        {
          step: 22,
          title: 'Generate Reports',
          description: 'Create business reports',
          actions: [
            'Generate sales reports',
            'Export financial data',
            'Create inventory reports',
            'Download order history',
          ],
          page: '/supplier/reports',
          status: 'optional',
        },
      ],
    },
    {
      phase: 'Team & Support',
      icon: Users,
      color: 'indigo',
      steps: [
        {
          step: 23,
          title: 'Manage Team',
          description: 'Add team members to organization',
          actions: [
            'Invite team members',
            'Assign roles (catalog-manager, order-manager, etc.)',
            'Manage team permissions',
            'View team activity',
          ],
          page: '/supplier/team',
          status: 'optional',
        },
        {
          step: 24,
          title: 'Support Tickets',
          description: 'Handle support requests',
          actions: [
            'View support tickets',
            'Respond to customer queries',
            'Resolve support issues',
            'Track ticket status',
          ],
          page: '/supplier/support',
          status: 'optional',
        },
        {
          step: 25,
          title: 'Account Settings',
          description: 'Manage supplier account',
          actions: [
            'Update organization profile',
            'Change business information',
            'Update contact details',
            'Configure settings',
            'Manage notifications',
          ],
          page: '/supplier/settings',
          status: 'ongoing',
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
          Complete Supplier Flow
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Step-by-step journey from registration to approval, product management, orders, and payouts
        </p>
      </div>

      <div className="space-y-12">
        {flowSteps.map((phase, phaseIndex) => {
          const PhaseIcon = phase.icon;
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600 border-blue-200',
            green: 'bg-green-50 text-green-600 border-green-200',
            purple: 'bg-purple-50 text-purple-600 border-purple-200',
            orange: 'bg-orange-50 text-orange-600 border-orange-200',
            yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
            teal: 'bg-teal-50 text-teal-600 border-teal-200',
            indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200',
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
                              : step.status === 'admin-action'
                              ? 'bg-purple-100 text-purple-700'
                              : step.status === 'automatic'
                              ? 'bg-blue-100 text-blue-700'
                              : step.status === 'ongoing'
                              ? 'bg-green-100 text-green-700'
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
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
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
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Admin Actions
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {
                flowSteps
                  .flatMap((p) => p.steps)
                  .filter((s) => s.status === 'admin-action').length
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


