import {
  Shield,
  Users,
  Package,
  ShoppingCart,
  RotateCcw,
  DollarSign,
  HelpCircle,
  BarChart3,
  Settings,
  CheckCircle,
  XCircle,
  Eye,
  Edit,
  Plus,
  Mail,
  ArrowRight,
  AlertTriangle,
  FileText,
  Database,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminFlowPage() {
  const flowSteps = [
    {
      phase: 'Admin Onboarding',
      icon: Shield,
      color: 'blue',
      steps: [
        {
          step: 1,
          title: 'Admin Account Creation',
          description: 'Super admin creates new admin account',
          actions: [
            'Super admin uses onboarding API',
            'Provide admin details (name, email, password)',
            'Admin user created',
            'Linked to platform organization',
            'Assigned Superadmin or specific admin role',
            'Verification email sent',
          ],
          page: '/admin/admins/invite',
          status: 'superadmin-action',
        },
        {
          step: 2,
          title: 'Email Verification',
          description: 'Admin verifies email address',
          actions: [
            'Receive verification email',
            'Click verification link',
            'Email verified',
            'Account activated',
          ],
          page: '/auth/verify',
          status: 'required',
        },
        {
          step: 3,
          title: 'First Login',
          description: 'Admin logs into platform',
          actions: [
            'Select account type: Admin',
            'Enter credentials',
            'Access admin dashboard',
            'View platform overview',
          ],
          page: '/auth/login',
          status: 'required',
        },
      ],
    },
    {
      phase: 'User Management',
      icon: Users,
      color: 'green',
      steps: [
        {
          step: 4,
          title: 'Manage Users',
          description: 'View and manage all platform users',
          actions: [
            'View all users (customers, suppliers, admins)',
            'Filter users by type/status',
            'View user details and activity',
            'Edit user information',
            'Deactivate/delete users if needed',
          ],
          page: '/admin/users',
          status: 'ongoing',
        },
        {
          step: 5,
          title: 'Review Supplier Applications',
          description: 'Review pending supplier onboarding requests',
          actions: [
            'View suppliers with status: PENDING',
            'Review organization details',
            'Check business information',
            'Verify documents and credentials',
            'Make approval decision',
          ],
          page: '/admin/suppliers',
          status: 'ongoing',
        },
        {
          step: 6,
          title: 'Approve/Reject Suppliers',
          description: 'Approve or reject supplier applications',
          actions: [
            'Approve: status → ACTIVE, onboardingStatus → APPROVED',
            'Reject: status → REJECTED, notify supplier',
            'Record verification details (verifiedBy, verifiedAt)',
            'Send approval/rejection email',
            'Supplier can now add products (if approved)',
          ],
          page: '/admin/suppliers',
          status: 'required',
        },
        {
          step: 7,
          title: 'Manage Admin Accounts',
          description: 'Manage admin users and roles',
          actions: [
            'View all admin accounts',
            'Invite new admins',
            'Assign roles to admins',
            'Manage admin permissions',
            'Deactivate admin accounts if needed',
          ],
          page: '/admin/admins',
          status: 'ongoing',
        },
        {
          step: 8,
          title: 'Configure Roles & Permissions',
          description: 'Set up role-based access control',
          actions: [
            'View all roles',
            'Create new roles',
            'Edit role permissions',
            'Assign roles to users',
            'Manage permission resources',
          ],
          page: '/admin/roles',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'Catalog Management',
      icon: Package,
      color: 'purple',
      steps: [
        {
          step: 9,
          title: 'Review Product Submissions',
          description: 'Review products pending approval',
          actions: [
            'View products with status: PENDING_APPROVAL',
            'Review product details and images',
            'Check product compliance',
            'Verify product information',
            'Make approval decision',
          ],
          page: '/admin/products',
          status: 'ongoing',
        },
        {
          step: 10,
          title: 'Approve/Reject Products',
          description: 'Approve or reject product submissions',
          actions: [
            'Approve: status → APPROVED, visible to customers',
            'Reject: status → REJECTED, notify supplier',
            'Add approval notes if needed',
            'Product goes live (if approved)',
          ],
          page: '/admin/products',
          status: 'required',
        },
        {
          step: 11,
          title: 'Manage Catalog',
          description: 'Oversee entire product catalog',
          actions: [
            'View all products across suppliers',
            'Edit any product if needed',
            'Delete products if necessary',
            'Manage categories and brands',
            'Bulk product operations',
          ],
          page: '/admin/products',
          status: 'ongoing',
        },
        {
          step: 12,
          title: 'Manage Categories & Brands',
          description: 'Organize product taxonomy',
          actions: [
            'Create/edit/delete categories',
            'Manage category hierarchy',
            'Add/edit/delete brands',
            'Organize product taxonomy',
          ],
          page: '/admin/categories',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'Order Oversight',
      icon: ShoppingCart,
      color: 'orange',
      steps: [
        {
          step: 13,
          title: 'Monitor All Orders',
          description: 'View all platform orders',
          actions: [
            'View orders across all suppliers',
            'Filter by status, date, supplier',
            'View order details and items',
            'Track order progress',
          ],
          page: '/admin/orders',
          status: 'ongoing',
        },
        {
          step: 14,
          title: 'Manage Order Issues',
          description: 'Handle order problems and disputes',
          actions: [
            'View problematic orders',
            'Update order status if needed',
            'Cancel orders if necessary',
            'Resolve payment issues',
            'Handle delivery problems',
          ],
          page: '/admin/orders',
          status: 'as-needed',
        },
        {
          step: 15,
          title: 'View Payments',
          description: 'Monitor payment transactions',
          actions: [
            'View all payment records',
            'Track payment status',
            'Handle payment disputes',
            'Review payment analytics',
          ],
          page: '/admin/payments',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'Returns Management',
      icon: RotateCcw,
      color: 'red',
      steps: [
        {
          step: 16,
          title: 'Monitor Returns',
          description: 'Oversee all return requests',
          actions: [
            'View all returns across platform',
            'Filter by status, supplier, date',
            'Review return details',
            'Track return processing',
          ],
          page: '/admin/returns',
          status: 'ongoing',
        },
        {
          step: 17,
          title: 'Handle Return Disputes',
          description: 'Resolve return-related issues',
          actions: [
            'Review disputed returns',
            'Mediate between customer and supplier',
            'Override return decisions if needed',
            'Process refunds if required',
          ],
          page: '/admin/returns',
          status: 'as-needed',
        },
      ],
    },
    {
      phase: 'Support Management',
      icon: HelpCircle,
      color: 'teal',
      steps: [
        {
          step: 18,
          title: 'View Support Tickets',
          description: 'Monitor all support tickets',
          actions: [
            'View tickets from customers and suppliers',
            'Filter by status, priority, category',
            'See ticket details and history',
            'Track ticket resolution',
          ],
          page: '/admin/support',
          status: 'ongoing',
        },
        {
          step: 19,
          title: 'Respond to Tickets',
          description: 'Handle support requests',
          actions: [
            'Assign tickets to support staff',
            'Respond to ticket messages',
            'Escalate complex issues',
            'Resolve and close tickets',
          ],
          page: '/admin/support',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'Financial Management',
      icon: DollarSign,
      color: 'yellow',
      steps: [
        {
          step: 20,
          title: 'Manage Supplier Payouts',
          description: 'Process supplier payment requests',
          actions: [
            'View pending payout requests',
            'Review payout amounts and details',
            'Approve payouts',
            'Process payments',
            'Update payout status',
          ],
          page: '/admin/supplier-payouts',
          status: 'ongoing',
        },
        {
          step: 21,
          title: 'Configure Commission',
          description: 'Set platform commission rates',
          actions: [
            'View commission settings',
            'Update commission rates',
            'Set commission rules',
            'Manage commission calculations',
          ],
          page: '/admin/commission-settings',
          status: 'ongoing',
        },
        {
          step: 22,
          title: 'Financial Reports',
          description: 'Generate financial reports',
          actions: [
            'View financial dashboard',
            'Generate revenue reports',
            'Export financial data',
            'Analyze platform economics',
          ],
          page: '/admin/finance',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'Analytics & Monitoring',
      icon: BarChart3,
      color: 'indigo',
      steps: [
        {
          step: 23,
          title: 'Platform Analytics',
          description: 'Monitor platform performance',
          actions: [
            'View analytics dashboard',
            'Track key metrics (users, orders, revenue)',
            'Analyze trends and patterns',
            'Generate insights',
          ],
          page: '/admin/analytics',
          status: 'ongoing',
        },
        {
          step: 24,
          title: 'System Health',
          description: 'Monitor platform health',
          actions: [
            'Check system health status',
            'Monitor performance metrics',
            'View error logs',
            'Track system resources',
          ],
          page: '/admin/system-health',
          status: 'ongoing',
        },
        {
          step: 25,
          title: 'Audit Logs',
          description: 'Review platform activity',
          actions: [
            'View audit logs',
            'Track user actions',
            'Monitor system changes',
            'Investigate issues',
          ],
          page: '/admin/audit-logs',
          status: 'ongoing',
        },
      ],
    },
    {
      phase: 'System Configuration',
      icon: Settings,
      color: 'gray',
      steps: [
        {
          step: 26,
          title: 'Platform Settings',
          description: 'Configure platform-wide settings',
          actions: [
            'Update platform settings',
            'Configure email templates',
            'Manage system parameters',
            'Set platform policies',
          ],
          page: '/admin/settings',
          status: 'ongoing',
        },
        {
          step: 27,
          title: 'Notifications',
          description: 'Manage platform notifications',
          actions: [
            'View platform notifications',
            'Send announcements',
            'Configure notification settings',
            'Manage notification templates',
          ],
          page: '/admin/notifications',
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
          Complete Admin Flow
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Step-by-step journey of admin operations: user management, approvals, oversight, and platform configuration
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
            red: 'bg-red-50 text-red-600 border-red-200',
            teal: 'bg-teal-50 text-teal-600 border-teal-200',
            yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
            indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            gray: 'bg-gray-50 text-gray-600 border-gray-200',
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
                              : step.status === 'superadmin-action'
                              ? 'bg-purple-100 text-purple-700'
                              : step.status === 'ongoing'
                              ? 'bg-green-100 text-green-700'
                              : step.status === 'as-needed'
                              ? 'bg-orange-100 text-orange-700'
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
              Ongoing Tasks
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {
                flowSteps
                  .flatMap((p) => p.steps)
                  .filter((s) => s.status === 'ongoing').length
              }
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


