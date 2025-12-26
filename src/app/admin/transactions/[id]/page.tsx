import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ReceiptText, Calendar, CheckCircle, XCircle, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getTransaction(id: string) {
  const transaction = await prisma.transaction.findUnique({
    where: { id },
  });

  return transaction;
}

export default async function AdminTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const transaction = await getTransaction(id);

  if (!transaction) {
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
      COMPLETED: { className: "bg-green-100 text-green-800", icon: CheckCircle },
      PENDING: { className: "bg-yellow-100 text-yellow-800", icon: Calendar },
      FAILED: { className: "bg-red-100 text-red-800", icon: XCircle },
      CANCELLED: { className: "bg-gray-100 text-gray-800", icon: XCircle },
    };

    const variant = variants[transaction.status] || variants.PENDING;
    const Icon = variant.icon;

    return (
      <Badge className={variant.className}>
        <Icon className="mr-1 h-3 w-3" />
        {transaction.status}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/transactions">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Transaction Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">Transaction Details</h1>
            <p className="mt-1 text-sm text-gray-600">ID: {transaction.id}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(transaction.status)}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Transaction Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ReceiptText className="h-4 w-4" />
              Transaction Information
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Type</dt>
                <dd className="text-sm text-gray-900">{transaction.type.replace(/_/g, ' ')}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Amount</dt>
                <dd className="text-sm text-gray-900 font-semibold flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  ₹{Number(transaction.amount).toFixed(2)}
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd>{getStatusBadge(transaction.status)}</dd>
              </div>
              {transaction.description && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Description</dt>
                  <dd className="text-sm text-gray-900">{transaction.description}</dd>
                </div>
              )}
              {transaction.referenceId && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Reference ID</dt>
                  <dd className="text-sm text-gray-900 font-mono">{transaction.referenceId}</dd>
                </div>
              )}
              {transaction.referenceType && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Reference Type</dt>
                  <dd className="text-sm text-gray-900">{transaction.referenceType}</dd>
                </div>
              )}
              {transaction.metadata && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Metadata</dt>
                  <dd className="text-sm text-gray-900">
                    <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto">
                      {JSON.stringify(transaction.metadata, null, 2)}
                    </pre>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Timestamps */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timestamps
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDateTime(transaction.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Updated</dt>
                <dd className="text-gray-900">{formatDateTime(transaction.updatedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

