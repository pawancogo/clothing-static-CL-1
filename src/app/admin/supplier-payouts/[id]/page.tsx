import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, DollarSign, Calendar, CheckCircle2, Clock, XCircle, Package, TrendingUp, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getPayout(id: string) {
  const payout = await prisma.supplierPayout.findUnique({
    where: { id },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      transactions: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      _count: {
        select: {
          transactions: true,
        },
      },
    },
  });

  return payout;
}

export default async function AdminSupplierPayoutDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const payout = await getPayout(id);

  if (!payout) {
    notFound();
  }

  const formatDateTime = (date: Date) => {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; icon: any }> = {
      COMPLETED: { className: "bg-green-100 text-green-800", icon: CheckCircle2 },
      PROCESSING: { className: "bg-yellow-100 text-yellow-800", icon: Clock },
      PENDING: { className: "bg-gray-100 text-gray-800", icon: Clock },
      FAILED: { className: "bg-red-100 text-red-800", icon: XCircle },
      CANCELLED: { className: "bg-red-100 text-red-800", icon: XCircle },
    };

    const variant = variants[payout.status] || variants.PENDING;
    const Icon = variant.icon;

    return (
      <Badge className={variant.className}>
        <Icon className="mr-1 h-3 w-3" />
        {payout.status}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/supplier-payouts">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Payout Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              Payout #{payout.id.slice(0, 8).toUpperCase()}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Period: {formatDateTime(payout.periodStart)} - {formatDateTime(payout.periodEnd)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(payout.status)}
          <Link href={`/admin/supplier-payouts/${payout.id}/edit`}>
            <Button>
              Edit
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              <div className="mt-3">
                {getStatusBadge(payout.status)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Payout Details */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Payout Details</h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Amount</dt>
                <dd className="text-sm text-gray-900 font-semibold">
                  ₹{Number(payout.amount).toFixed(2)}
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Commission</dt>
                <dd className="text-sm text-gray-900">₹{Number(payout.commission).toFixed(2)}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Order Count</dt>
                <dd className="text-sm text-gray-900">{payout.orderCount}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd>{getStatusBadge(payout.status)}</dd>
              </div>
              {payout.transactionId && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Transaction ID</dt>
                  <dd className="text-sm text-gray-900 font-mono">{payout.transactionId}</dd>
                </div>
              )}
              {payout.notes && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Notes</dt>
                  <dd className="text-sm text-gray-900 whitespace-pre-wrap">{payout.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Period Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Period Information
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Period Start</dt>
                <dd className="text-sm text-gray-900">{formatDateTime(payout.periodStart)}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Period End</dt>
                <dd className="text-sm text-gray-900">{formatDateTime(payout.periodEnd)}</dd>
              </div>
            </dl>
          </div>

          {/* Transactions */}
          {payout.transactions && payout.transactions.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Related Transactions</h2>
              <div className="space-y-2">
                {payout.transactions.map((transaction) => (
                  <Link
                    key={transaction.id}
                    href={`/admin/transactions/${transaction.id}`}
                    className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3 hover:bg-gray-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {transaction.type.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDateTime(transaction.createdAt)}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      ₹{Number(transaction.amount).toFixed(2)}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Organization Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Organization
            </h2>
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">{payout.organization.name}</p>
              <p className="text-sm text-gray-500">{payout.organization.slug}</p>
              <Link
                href={`/admin/organizations/${payout.organization.id}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View Organization →
              </Link>
            </div>
          </div>

          {/* Timestamps */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timestamps
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDateTime(payout.createdAt)}</dd>
              </div>
              {payout.processedAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Processed At</dt>
                  <dd className="text-gray-900">{formatDateTime(payout.processedAt)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Updated</dt>
                <dd className="text-gray-900">{formatDateTime(payout.updatedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

