import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MessageSquare, Calendar, User, Lock, Unlock, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getTicketMessage(id: string) {
  const message = await prisma.ticketMessage.findUnique({
    where: { id },
    include: {
      ticket: {
        select: {
          id: true,
          ticketNumber: true,
          subject: true,
          status: true,
          priority: true,
        },
      },
    },
  });

  return message;
}

export default async function AdminTicketMessageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const message = await getTicketMessage(id);

  if (!message) {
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

  const isCustomerMessage = !!message.userId;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/ticket-messages">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Ticket Message Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">Message Details</h1>
            <p className="mt-1 text-sm text-gray-600">
              From ticket: {message.ticket.ticketNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {message.isInternal ? (
            <Badge className="bg-red-100 text-red-800">
              <Lock className="mr-1 h-3 w-3" />
              Internal
            </Badge>
          ) : (
            <Badge className="bg-green-100 text-green-800">
              <Unlock className="mr-1 h-3 w-3" />
              Public
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Message Content */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Message Content
            </h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-wrap">{message.message}</p>
            </div>
          </div>

          {/* Attachments */}
          {/* Attachments are not directly loaded on the message model in the current schema.
              Use the ticket attachments list page instead if needed. */}

          {/* Ticket Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Related Ticket</h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Ticket Number</dt>
                <dd className="text-sm text-gray-900">
                  <Link
                    href={`/admin/support/${message.ticket.id}`}
                    className="text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {message.ticket.ticketNumber}
                  </Link>
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Subject</dt>
                <dd className="text-sm text-gray-900">{message.ticket.subject}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="text-sm text-gray-900">{message.ticket.status}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Priority</dt>
                <dd className="text-sm text-gray-900">{message.ticket.priority}</dd>
              </div>
              <div className="mt-4">
                <Link
                  href={`/admin/support/${message.ticket.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View Full Ticket →
                </Link>
              </div>
            </dl>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* User Information */}
          {message.userId && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="h-4 w-4" />
                Author
              </h2>
              <dl className="space-y-3">
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Name</dt>
                  <dd className="text-sm text-gray-900">
                    {isCustomerMessage ? "Customer" : "Support team"}
                  </dd>
                </div>
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Email</dt>
                  <dd className="text-sm text-gray-900">
                    {isCustomerMessage ? "Customer email" : "—"}
                  </dd>
                </div>
                <div className="mt-4">
                  <p className="text-xs text-gray-500">
                    User detail linking is not available for this message.
                  </p>
                </div>
              </dl>
            </div>
          )}

          {/* Message Metadata */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timestamps
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDateTime(message.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Updated</dt>
                <dd className="text-gray-900">{formatDateTime(message.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          {/* Message Status */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Message Status</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Visibility</span>
                {message.isInternal ? (
                  <Badge className="bg-red-100 text-red-800">
                    <Lock className="mr-1 h-3 w-3" />
                    Internal Only
                  </Badge>
                ) : (
                  <Badge className="bg-green-100 text-green-800">
                    <Unlock className="mr-1 h-3 w-3" />
                    Public
                  </Badge>
                )}
              </div>
              {/* Attachment count not available on message without explicit include in current schema */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

