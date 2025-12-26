import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";
import { TicketReplyForm } from "@/components/supplier/TicketReplyForm";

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

export default async function SupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/support");
  const { id } = await params;

  let ticket = await prisma.supportTicket.findFirst({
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
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
      },
      attachments: true,
    },
  });

  if (!ticket) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Ticket not found</p>
        </div>
        <Link href="/supplier/support">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tickets
          </Button>
        </Link>
      </div>
    );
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/supplier/support">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Support Ticket
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              {ticket.ticketNumber}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Created on {new Date(ticket.createdAt).toLocaleString()}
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
                  href={`/supplier/orders/${order.id}`}
                  className="text-indigo-600"
                >
                  {order.orderNumber}
                </Link>
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">Conversation</h2>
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
                          ? ticket.user?.name || ticket.user?.email || "Customer"
                          : message.userId
                          ? "Support team"
                          : "System"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {message.userId === ticket.userId
                          ? ticket.user?.email || "—"
                          : message.userId
                          ? "Support team"
                          : "System message"}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400">
                      {new Date(message.createdAt).toLocaleString()}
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

          <TicketReplyForm ticketId={ticket.id} />
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Customer</h2>
            <p className="text-sm text-gray-900 font-semibold">
              {ticket.user?.name || "N/A"}
            </p>
            <p className="text-sm text-gray-500">{ticket.user?.email || "—"}</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-2">
            <h2 className="text-lg font-semibold text-gray-900">Ticket Details</h2>
            <dl className="text-sm">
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
                  {new Date(ticket.createdAt).toLocaleDateString()}
                </dd>
              </div>
              {ticket.resolvedAt && (
                <div className="flex items-center justify-between py-1">
                  <dt className="text-gray-500">Resolved</dt>
                  <dd className="text-gray-900">
                    {new Date(ticket.resolvedAt).toLocaleDateString()}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {ticket.attachments.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-semibold text-gray-900">Attachments</h2>
              <div className="space-y-2 text-sm">
                {ticket.attachments.map((attachment) => (
                  <a
                    key={attachment.id}
                    href={(attachment as any).url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:text-indigo-800"
                  >
                    {attachment.name}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

