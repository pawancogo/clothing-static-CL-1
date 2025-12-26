import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, FileText, Calendar, Image as ImageIcon, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getTicketAttachment(id: string) {
  const attachment = await prisma.ticketAttachment.findUnique({
    where: { id },
    include: {
      ticket: {
        select: {
          id: true,
          ticketNumber: true,
          subject: true,
          status: true,
        },
      },
    },
  });

  return attachment;
}

export default async function AdminTicketAttachmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const attachment = await getTicketAttachment(id);

  if (!attachment) {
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

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const isImage = attachment.mimeType.startsWith('image/');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/ticket-attachments">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Ticket Attachment Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">{attachment.name}</h1>
            <p className="mt-1 text-sm text-gray-600">
              From ticket: {attachment.ticket.ticketNumber}
            </p>
          </div>
        </div>
        <a
          href={(attachment as any).url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Download className="h-4 w-4" />
          Download
        </a>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* File Preview */}
          {isImage ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Preview</h2>
              <div className="relative aspect-video rounded-lg border border-gray-200 bg-gray-100 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={(attachment as any).url}
                  alt={attachment.name}
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">File Information</h2>
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-sm text-gray-500">Preview not available for this file type</p>
                  <a
                    href={(attachment as any).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700"
                  >
                    <Download className="h-4 w-4" />
                    Download to view
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Attachment Details */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Attachment Details</h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">File Name</dt>
                <dd className="text-sm text-gray-900">{attachment.name}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">MIME Type</dt>
                <dd className="text-sm text-gray-900">{attachment.mimeType}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Size</dt>
                <dd className="text-sm text-gray-900">{formatFileSize(attachment.size)}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">URL</dt>
                <dd className="text-sm text-gray-900 break-all">
                  <a
                    href={(attachment as any).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {(attachment as any).url}
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {/* Ticket Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Paperclip className="h-4 w-4" />
              Related Ticket
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Ticket Number</dt>
                <dd className="text-sm text-gray-900">
                  <Link
                    href={`/admin/support/${attachment.ticket.id}`}
                    className="text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {attachment.ticket.ticketNumber}
                  </Link>
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Subject</dt>
                <dd className="text-sm text-gray-900">{attachment.ticket.subject}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="text-sm text-gray-900">{attachment.ticket.status}</dd>
              </div>
              <div className="mt-4">
                <Link
                  href={`/admin/support/${attachment.ticket.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View Ticket →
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
                <dd className="text-gray-900">{formatDateTime(attachment.createdAt)}</dd>
              </div>
              {/* Updated timestamp is not available on attachments model; createdAt is shown above */}
            </dl>
          </div>

          {/* Quick Actions */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <a
                href={(attachment as any).url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Download className="h-4 w-4" />
                Download File
              </a>
              <Link
                href={`/admin/support/${attachment.ticket.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
              >
                <FileText className="h-4 w-4" />
                View Ticket
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

