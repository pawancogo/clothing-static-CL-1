import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CreditCard, Calendar, CheckCircle, XCircle, Package, User } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getPayment(id: string) {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          total: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  return payment;
}

export default async function AdminPaymentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const payment = await getPayment(id);

  if (!payment) {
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
      PAID: { className: "bg-green-100 text-green-800", icon: CheckCircle },
      PENDING: { className: "bg-yellow-100 text-yellow-800", icon: Calendar },
      FAILED: { className: "bg-red-100 text-red-800", icon: XCircle },
      REFUNDED: { className: "bg-blue-100 text-blue-800", icon: CheckCircle },
      CANCELLED: { className: "bg-gray-100 text-gray-800", icon: XCircle },
    };

    const variant = variants[payment.status] || variants.PENDING;
    const Icon = variant.icon;

    return (
      <Badge className={variant.className}>
        <Icon className="mr-1 h-3 w-3" />
        {payment.status}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/payments">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Payment Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">Payment Details</h1>
            <p className="mt-1 text-sm text-gray-600">
              Transaction ID: {payment.transactionId || 'N/A'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(payment.status)}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Payment Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Payment Information
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Amount</dt>
                <dd className="text-sm text-gray-900 font-semibold">
                  ₹{Number(payment.amount).toFixed(2)}
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Payment Method</dt>
                <dd className="text-sm text-gray-900">{payment.method.replace(/_/g, ' ')}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd>{getStatusBadge(payment.status)}</dd>
              </div>
              {payment.transactionId && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Transaction ID</dt>
                  <dd className="text-sm text-gray-900 font-mono">{payment.transactionId}</dd>
                </div>
              )}
              {payment.paymentGateway && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Payment Gateway</dt>
                  <dd className="text-sm text-gray-900">{payment.paymentGateway}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Order Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Related Order
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Order Number</dt>
                <dd className="text-sm text-gray-900">
                  <Link
                    href={`/admin/orders/${payment.order.id}`}
                    className="text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {payment.order.orderNumber}
                  </Link>
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Order Total</dt>
                <dd className="text-sm text-gray-900">₹{Number(payment.order.total).toFixed(2)}</dd>
              </div>
              <div className="mt-4">
                <Link
                  href={`/admin/orders/${payment.order.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View Order Details →
                </Link>
              </div>
            </dl>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="h-4 w-4" />
              Customer
            </h2>
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">
                {payment.order.user.name || 'N/A'}
              </p>
              <p className="text-sm text-gray-500">{payment.order.user.email}</p>
              <Link
                href={`/admin/users/${payment.order.user.id}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View User Profile →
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
                <dd className="text-gray-900">{formatDateTime(payment.createdAt)}</dd>
              </div>
              {payment.paidAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Paid At</dt>
                  <dd className="text-gray-900">{formatDateTime(payment.paidAt)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Updated</dt>
                <dd className="text-gray-900">{formatDateTime(payment.updatedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

