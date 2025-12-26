import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, Image as ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";
import { ReturnProcessingActions } from "@/components/supplier/ReturnProcessingActions";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function ReturnDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/returns");
  const { id } = await params;

  const returnRequest = await prisma.return.findFirst({
    where: {
      id,
      organizationId: payload.organizationId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      order: {
        select: {
          id: true,
          orderNumber: true,
          total: true,
          createdAt: true,
          fulfillmentStatus: true,
          status: true,
        },
      },
      items: {
        include: {
          product: { select: { id: true, name: true } },
          variant: { select: { id: true, name: true, sku: true } },
        },
      },
      images: true,
      statusLogs: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!returnRequest) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Return not found</p>
        </div>
        <Link href="/supplier/returns">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Returns
          </Button>
        </Link>
      </div>
    );
  }

  const statusBadgeClass =
    returnRequest.status === "REFUNDED"
      ? "bg-green-100 text-green-800"
      : returnRequest.status === "REJECTED"
      ? "bg-red-100 text-red-800"
      : "bg-indigo-50 text-indigo-700";

  const refundBadgeClass =
    returnRequest.refundStatus === "COMPLETED"
      ? "bg-green-100 text-green-800"
      : returnRequest.refundStatus === "FAILED"
      ? "bg-red-100 text-red-800"
      : "bg-amber-50 text-amber-700";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/supplier/returns">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Return Detail
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              {returnRequest.returnNumber}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Created on {new Date(returnRequest.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={statusBadgeClass}>
            {returnRequest.status.replace(/_/g, " ")}
          </Badge>
          <Badge className={refundBadgeClass}>
            Refund: {returnRequest.refundStatus.replace(/_/g, " ")}
          </Badge>
        </div>
      </div>

      <ReturnProcessingActions
        returnId={returnRequest.id}
        status={returnRequest.status}
        refundStatus={returnRequest.refundStatus}
        refundAmount={returnRequest.refundAmount ? Number(returnRequest.refundAmount) : undefined}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Return items</h2>
            <div className="space-y-3">
              {returnRequest.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-gray-100 p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-indigo-600">
                        <Link href={`/supplier/products/${item.product.id}`}>
                          {item.product.name}
                        </Link>
                      </p>
                      {item.variant && (
                        <p className="text-xs text-gray-500">
                          Variant: {item.variant.name || item.variant.sku}
                        </p>
                      )}
                    </div>
                    <p className="text-sm font-medium text-gray-900">Qty: {item.quantity}</p>
                  </div>
                  {item.reason && (
                    <p className="text-xs text-gray-500">Reason: {item.reason}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {returnRequest.images.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Evidence</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {returnRequest.images.map((image) => (
                  <div
                    key={image.id}
                    className="relative aspect-video overflow-hidden rounded-lg border border-gray-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={image.alt || "Return evidence"}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Reason</h2>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {returnRequest.reason}
            </p>
          </div>

          {returnRequest.rejectedReason && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-red-900 mb-2">Rejection reason</h2>
              <p className="text-sm text-red-800 whitespace-pre-wrap">
                {returnRequest.rejectedReason}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Return summary</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Status</dt>
                <dd className="text-gray-900">{returnRequest.status.replace(/_/g, " ")}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Refund status</dt>
                <dd className="text-gray-900">{returnRequest.refundStatus.replace(/_/g, " ")}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Refund amount</dt>
                <dd className="text-gray-900">
                  {returnRequest.refundAmount
                    ? `₹${Number(returnRequest.refundAmount).toFixed(2)}`
                    : "Not set"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Order</dt>
                <dd className="text-gray-900">
                  <Link href={`/supplier/orders/${returnRequest.order.id}`} className="text-indigo-600">
                    {returnRequest.order.orderNumber}
                  </Link>
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Customer</h2>
            <p className="text-sm text-gray-900 font-medium">
              {returnRequest.user.name || "N/A"}
            </p>
            <p className="text-sm text-gray-500">{returnRequest.user.email}</p>
            {returnRequest.user.phone && (
              <p className="text-sm text-gray-500">{returnRequest.user.phone}</p>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Status timeline</h2>
            <div className="space-y-4">
              {returnRequest.statusLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-indigo-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {log.status.replace(/_/g, " ")}
                    </p>
                    {log.notes && (
                      <p className="text-xs text-gray-500 mt-1">{log.notes}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
              {returnRequest.statusLogs.length === 0 && (
                <p className="text-sm text-gray-500">No status changes recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

