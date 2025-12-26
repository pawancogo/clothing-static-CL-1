import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Package, Image as ImageIcon, Clock } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

interface ReturnDetailPageProps {
  params: Promise<{ returnId: string }>;
}

export default async function ReturnDetailPage({ params }: ReturnDetailPageProps) {
  const payload = await requireCustomerSession();
  const { returnId } = await params;

  const returnRequest = await prisma.return.findFirst({
    where: {
      id: returnId,
      userId: payload.userId,
    },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          total: true,
          createdAt: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              images: { take: 1 },
            },
          },
          variant: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
        },
      },
      images: true,
      statusLogs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!returnRequest) {
    return (
      <div className="space-y-6">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Account', href: '/customer' },
            { label: 'My Returns', href: '/customer/returns' },
            { label: 'Return Not Found' },
          ]}
        />
        <div className="flex items-center gap-4">
          <BackButton href="/customer/returns" />
        </div>
        <div className="space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Return not found
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            We couldn&apos;t find this return request in your account. It may have been closed or the link could be incorrect.
          </p>
          <Link
            href="/customer/returns"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700"
          >
            Back to Returns
          </Link>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'APPROVED':
        return 'bg-gray-100 text-gray-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getRefundStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Returns', href: '/customer/returns' },
          { label: `Return #${returnRequest.returnNumber}` },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer/returns" />
      </div>
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Return Details</h1>
        <p className="mt-1 text-gray-600">Return #{returnRequest.returnNumber}</p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Return Status</p>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 ${getStatusColor(
                  returnRequest.status
                )}`}
              >
                {returnRequest.status.replace(/_/g, ' ')}
              </span>
            </div>
            <RotateCcw className="h-8 w-8 text-gray-400" />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Refund Status</p>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 ${getRefundStatusColor(
                  returnRequest.refundStatus
                )}`}
              >
                {returnRequest.refundStatus.replace(/_/g, ' ')}
              </span>
            </div>
            <Package className="h-8 w-8 text-gray-400" />
          </div>
        </div>
      </div>

      {/* Return Items */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Return Items</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {returnRequest.items.map((item) => (
            <div key={item.id} className="p-6 flex items-start gap-4">
              {item.product.images[0] && (
                <img
                  src={item.product.images[0].url}
                  alt={item.product.name}
                  className="h-24 w-24 rounded-lg object-cover"
                />
              )}
              <div className="flex-1">
                <h3 className="text-lg font-medium text-gray-900">{item.product.name}</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {item.variant?.name || 'N/A'} {item.variant?.sku && `• SKU: ${item.variant.sku}`}
                </p>
                <p className="text-sm text-gray-600 mt-1">Quantity: {item.quantity}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Return Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Return Information</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Return Number</dt>
              <dd className="font-medium text-gray-900">{returnRequest.returnNumber}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Order Number</dt>
              <dd className="font-medium text-gray-900">
                <Link
                  href={`/customer/orders/${returnRequest.order.id}`}
                  className="text-indigo-600 hover:text-indigo-700"
                >
                  {returnRequest.order.orderNumber}
                </Link>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Return Reason</dt>
              <dd className="font-medium text-gray-900">
                {returnRequest.reason || 'Not specified'}
              </dd>
            </div>
            {returnRequest.reason && (
              <div>
                <dt className="text-gray-600 mb-1">Reason</dt>
                <dd className="text-gray-900">{returnRequest.reason}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-gray-600">Created</dt>
              <dd className="font-medium text-gray-900">
                {new Date(returnRequest.createdAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Refund Information</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Refund Amount</dt>
              <dd className="font-medium text-gray-900">
                {returnRequest.refundAmount
                  ? `₹${parseFloat(returnRequest.refundAmount.toString()).toLocaleString('en-IN')}`
                  : 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Refund Status</dt>
              <dd className="font-medium">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRefundStatusColor(
                    returnRequest.refundStatus
                  )}`}
                >
                  {returnRequest.refundStatus.replace(/_/g, ' ')}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Return Images */}
      {returnRequest.images && returnRequest.images.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Return Images</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {returnRequest.images.map((image) => (
              <div key={image.id} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                <img
                  src={image.url}
                  alt="Return image"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Timeline */}
      {returnRequest.statusLogs && returnRequest.statusLogs.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Status History</h2>
          <div className="space-y-4">
            {returnRequest.statusLogs.map((log, index) => (
              <div key={log.id} className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                    <Clock className="h-4 w-4 text-indigo-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {log.status.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(log.createdAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: 'numeric',
                    })}
                  </p>
                  {log.notes && (
                    <p className="text-sm text-gray-600 mt-1">{log.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

