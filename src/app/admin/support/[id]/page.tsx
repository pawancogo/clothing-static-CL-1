import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MessageSquare, User, Calendar, Package, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

const statusColors: Record<string, string> = {
  OPEN: "bg-indigo-50 text-indigo-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  WAITING_CUSTOMER: "bg-amber-50 text-amber-700",
  RESOLVED: "bg-green-50 text-green-700",
  CLOSED: "bg-gray-100 text-gray-700",
};

const priorityColors: Record<string, string> = {
  LOW: "bg-gray-100 text-gray-700",
  MEDIUM: "bg-indigo-50 text-indigo-700",
  HIGH: "bg-orange-50 text-orange-700",
  URGENT: "bg-red-50 text-red-700",
};

export default async function AdminSupportTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
      },
      attachments: true,
    },
  });

  if (!ticket) {
    notFound();
  }

  // Fetch order separately if orderId exists (since there's no relation defined)
  let order = null;
  if (ticket.orderId) {
    const orderData = await prisma.order.findUnique({
      where: { id: ticket.orderId },
      select: { id: true, orderNumber: true },
    });
    if (orderData) {
      order = orderData;
    }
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/support">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Support Ticket Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              {ticket.ticketNumber}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Created on {formatDateTime(ticket.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={priorityColors[ticket.priority] || "bg-gray-100 text-gray-700"}>
            {ticket.priority}
          </Badge>
          <Badge className={statusColors[ticket.status] || "bg-gray-100 text-gray-700"}>
            {ticket.status.replace(/_/g, " ")}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">{ticket.subject}</h2>
            <p className="text-sm text-gray-500">
              Category: {ticket.category || "General"} · Priority: {ticket.priority}
            </p>
            {order && (
              <p className="text-sm text-gray-500">
                Related order:{" "}
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="text-indigo-600 hover:text-indigo-700"
                >
                  {order.orderNumber}
                </Link>
              </p>
            )}
            {(ticket as any).description && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-500 mb-2">Description</p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {(ticket as any).description}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Conversation
            </h2>
            <div className="space-y-4">
              {ticket.messages.map((message) => (
                <div
                  key={message.id}
                  className="rounded-lg border border-gray-100 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {message.userId === ticket.userId
                          ? ticket.user.name || ticket.user.email
                          : message.userId
                          ? "Support team"
                          : "System"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {message.userId === ticket.userId
                          ? ticket.user.email
                          : message.userId
                          ? "Support team"
                          : "System message"}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400">
                      {formatDateTime(message.createdAt)}
                    </p>
                  </div>
                  <p className="mt-3 text-sm text-gray-700 whitespace-pre-wrap">
                    {message.message}
                  </p>
                </div>
              ))}
              {ticket.messages.length === 0 && (
                <p className="text-sm text-gray-500">No messages yet.</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <User className="h-4 w-4" />
              Customer
            </h2>
            <p className="text-sm text-gray-900 font-semibold">
              {ticket.user.name || "N/A"}
            </p>
            <p className="text-sm text-gray-500">{ticket.user.email}</p>
            <Link
              href={`/admin/users/${ticket.user.id}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View User Profile →
            </Link>
          </div>

          {ticket.organization && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Organization
              </h2>
              <p className="text-sm text-gray-900 font-semibold">
                {ticket.organization.name}
              </p>
              <p className="text-sm text-gray-500">{ticket.organization.slug}</p>
              <Link
                href={`/admin/organizations/${ticket.organization.id}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View Organization →
              </Link>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Ticket Details
            </h2>
            <dl className="text-sm space-y-2">
              <div className="flex items-center justify-between py-1">
                <dt className="text-gray-500">Status</dt>
                <dd className="text-gray-900">{ticket.status.replace(/_/g, " ")}</dd>
              </div>
              <div className="flex items-center justify-between py-1">
                <dt className="text-gray-500">Priority</dt>
                <dd className="text-gray-900">{ticket.priority}</dd>
              </div>
              <div className="flex items-center justify-between py-1">
                <dt className="text-gray-500">Category</dt>
                <dd className="text-gray-900">{ticket.category || "General"}</dd>
              </div>
              <div className="flex items-center justify-between py-1">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">
                  {formatDateTime(ticket.createdAt)}
                </dd>
              </div>
              {ticket.resolvedAt && (
                <div className="flex items-center justify-between py-1">
                  <dt className="text-gray-500">Resolved</dt>
                  <dd className="text-gray-900">
                    {formatDateTime(ticket.resolvedAt)}
                  </dd>
                </div>
              )}
              {ticket.isEscalated && (
                <div className="flex items-center justify-between py-1">
                  <dt className="text-gray-500">Escalated</dt>
                  <dd>
                    <Badge className="bg-red-100 text-red-800">Yes</Badge>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {ticket.attachments && ticket.attachments.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-semibold text-gray-900">Attachments</h2>
              <div className="space-y-2 text-sm">
                {ticket.attachments.map((attachment) => (
                  <Link
                    key={attachment.id}
                    href={`/admin/ticket-attachments/${attachment.id}`}
                    className="block text-indigo-600 hover:text-indigo-800"
                  >
                    {attachment.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

