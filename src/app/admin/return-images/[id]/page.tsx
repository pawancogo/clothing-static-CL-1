import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Image as ImageIcon, Calendar, RotateCcw, Package } from "lucide-react";
import { Button } from "@/components/ui/button";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getReturnImage(id: string) {
  const image = await prisma.returnImage.findUnique({
    where: { id },
    include: {
      return: {
        select: {
          id: true,
          returnNumber: true,
          status: true,
          reason: true,
        },
      },
    },
  });

  return image;
}

export default async function AdminReturnImageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const image = await getReturnImage(id);

  if (!image) {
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/return-images">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Return Image Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">Return Image</h1>
            <p className="mt-1 text-sm text-gray-600">
              From return: {image.return.returnNumber}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image Preview */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Image Preview</h2>
            <div className="relative aspect-video rounded-lg border border-gray-200 bg-gray-100 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.alt || "Return image"}
                className="h-full w-full object-contain"
              />
            </div>
          </div>

          {/* Image Details */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Image Details</h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Alt Text</dt>
                <dd className="text-sm text-gray-900">{image.alt || "N/A"}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">URL</dt>
                <dd className="text-sm text-gray-900 break-all">
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {image.url}
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {/* Return Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <RotateCcw className="h-4 w-4" />
              Related Return
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Return Number</dt>
                <dd className="text-sm text-gray-900">
                  <Link
                    href={`/admin/returns/${image.return.id}`}
                    className="text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {image.return.returnNumber}
                  </Link>
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="text-sm text-gray-900">{image.return.status}</dd>
              </div>
              {image.return.reason && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Reason</dt>
                  <dd className="text-sm text-gray-900">{image.return.reason}</dd>
                </div>
              )}
              <div className="mt-4">
                <Link
                  href={`/admin/returns/${image.return.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View Return Details →
                </Link>
              </div>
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
                <dd className="text-gray-900">{formatDateTime(image.createdAt)}</dd>
              </div>
            </dl>
          </div>

          {/* Quick Actions */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <a
                href={image.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <ImageIcon className="h-4 w-4" />
                Open Image
              </a>
              <Link
                href={`/admin/returns/${image.return.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
              >
                <Package className="h-4 w-4" />
                View Return
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

