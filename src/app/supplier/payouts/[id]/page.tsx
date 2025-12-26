import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { 
  ArrowLeft, 
  DollarSign, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  XCircle,
  Package,
  TrendingUp
} from 'lucide-react';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function PayoutDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const payload = await requireSupplierSession('/supplier/payouts');
  const { id } = await params;

  const payout = await prisma.supplierPayout.findFirst({
    where: {
      id,
      organizationId: payload.organizationId,
    },
    include: {
      transactions: {
        orderBy: { createdAt: 'desc' },
      },
      _count: {
        select: {
          transactions: true,
        },
      },
    },
  });

  if (!payout) {
    notFound();
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return CheckCircle2;
      case 'PROCESSING':
      case 'PENDING':
        return Clock;
      case 'FAILED':
      case 'CANCELLED':
        return XCircle;
      default:
        return DollarSign;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'PROCESSING':
        return 'bg-yellow-100 text-yellow-800';
      case 'PENDING':
        return 'bg-gray-100 text-gray-800';
      case 'FAILED':
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const StatusIcon = getStatusIcon(payout.status);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/supplier/payouts"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Payouts
        </Link>
      </div>

      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Payout Details
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Payout #{payout.id.slice(0, 8).toUpperCase()}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          View payout details and transaction history
        </p>
      </section>

      {/* Payout Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Amount</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{Number(payout.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </p>
            </div>
            <DollarSign className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Commission</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{Number(payout.commission).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Orders</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                {payout.orderCount}
              </p>
            </div>
            <Package className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Status</p>
              <div className="mt-3 flex items-center gap-2">
                <StatusIcon className={`h-5 w-5 ${
                  payout.status === 'COMPLETED'
                    ? 'text-green-600'
                    : payout.status === 'FAILED' || payout.status === 'CANCELLED'
                    ? 'text-red-600'
                    : 'text-yellow-600'
                }`} />
                <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(payout.status)}`}>
                  {payout.status}
                </span>
              </div>
            </div>
            <Calendar className="h-8 w-8 text-indigo-600" />
          </div>
        </div>
      </section>

      {/* Payout Details */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Payout Information</h2>
          <dl className="space-y-4">
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-gray-500">Period</dt>
              <dd className="text-sm text-gray-900">
                {new Date(payout.periodStart).toLocaleDateString()} - {new Date(payout.periodEnd).toLocaleDateString()}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-gray-500">Currency</dt>
              <dd className="text-sm text-gray-900">{payout.currency}</dd>
            </div>
            {payout.transactionId && (
              <div className="flex items-center justify-between">
                <dt className="text-sm font-medium text-gray-500">Transaction ID</dt>
                <dd className="text-sm text-gray-900 font-mono">{payout.transactionId}</dd>
              </div>
            )}
            {payout.processedAt && (
              <div className="flex items-center justify-between">
                <dt className="text-sm font-medium text-gray-500">Processed At</dt>
                <dd className="text-sm text-gray-900">
                  {new Date(payout.processedAt).toLocaleString()}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-gray-500">Created</dt>
              <dd className="text-sm text-gray-900">
                {new Date(payout.createdAt).toLocaleString()}
              </dd>
            </div>
            {payout.notes && (
              <div className="pt-4 border-t border-gray-200">
                <dt className="text-sm font-medium text-gray-500 mb-2">Notes</dt>
                <dd className="text-sm text-gray-700 whitespace-pre-wrap">{payout.notes}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Summary</h2>
          <dl className="space-y-4">
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-gray-500">Total Orders</dt>
              <dd className="text-sm font-semibold text-gray-900">{payout.orderCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-gray-500">Commission Rate</dt>
              <dd className="text-sm text-gray-900">
                {((Number(payout.commission) / Number(payout.amount)) * 100).toFixed(2)}%
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-gray-500">Transactions</dt>
              <dd className="text-sm text-gray-900">{payout._count.transactions}</dd>
            </div>
            <div className="pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <dt className="text-base font-semibold text-gray-900">Net Payout</dt>
                <dd className="text-2xl font-bold text-indigo-600">
                  ₹{Number(payout.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </dd>
              </div>
            </div>
          </dl>
        </section>
      </div>

      {/* Transactions */}
      {payout.transactions.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Related Transactions</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {payout.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {transaction.type.replace(/_/g, ' ')}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                      ₹{Number(transaction.amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                        transaction.status === 'COMPLETED'
                          ? 'bg-green-100 text-green-800'
                          : transaction.status === 'FAILED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {transaction.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(transaction.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

