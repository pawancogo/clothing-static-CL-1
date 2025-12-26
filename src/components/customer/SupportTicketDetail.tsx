'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

interface SupportTicketDetailProps {
  ticket: {
    id: string;
    ticketNumber: string;
    subject: string;
    category: string;
    priority: string;
    status: string;
    userId: string;
    order?: { orderNumber: string | null } | null;
    messages: Array<{
      id: string;
      userId: string | null;
      message: string;
      createdAt: string; // ISO string from server
      ticket: {
        userId: string;
      };
    }>;
  };
}

interface RelatedTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  createdAt: string; // ISO string from API
  updatedAt: string; // ISO string from API
}

export function SupportTicketDetail({ ticket }: SupportTicketDetailProps) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAllMessages, setShowAllMessages] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [relatedTickets, setRelatedTickets] = useState<RelatedTicket[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const messagesPerPage = 10;
  const initialMessagesCount = 3;

  // Paginate messages
  const paginatedMessages = useMemo(() => {
    const messagesToShow = showAllMessages ? ticket.messages : ticket.messages.slice(0, initialMessagesCount);
    const startIndex = (currentPage - 1) * messagesPerPage;
    const endIndex = startIndex + messagesPerPage;
    return messagesToShow.slice(startIndex, endIndex);
  }, [ticket.messages, showAllMessages, currentPage]);

  const totalPages = useMemo(() => {
    const messagesToShow = showAllMessages ? ticket.messages : ticket.messages.slice(0, initialMessagesCount);
    return Math.ceil(messagesToShow.length / messagesPerPage);
  }, [ticket.messages, showAllMessages]);

  const hasMoreMessages = ticket.messages.length > initialMessagesCount;

  // Fetch related tickets
  useEffect(() => {
    const fetchRelated = async () => {
      try {
        const response = await fetch(`/api/customer/support/${ticket.id}/related?limit=4`);
        if (response.ok) {
          const data = await response.json();
          setRelatedTickets(data.tickets || []);
        }
      } catch (error) {
        console.error('Error fetching related tickets:', error);
      } finally {
        setLoadingRelated(false);
      }
    };

    fetchRelated();
  }, [ticket.id]);

  const handleReply = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!message) {
      toast.error('Message is required');
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/customer/support/${ticket.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message }),
      });
      if (response.ok) {
        setMessage('');
        toast.success('Reply sent');
        router.refresh();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to send reply');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusColor =
    ticket.status === 'RESOLVED' || ticket.status === 'CLOSED'
      ? 'bg-green-100 text-green-800'
      : ticket.status === 'IN_PROGRESS'
        ? 'bg-blue-100 text-blue-800'
        : 'bg-yellow-100 text-yellow-800';

  const priorityColor =
    ticket.priority === 'URGENT'
      ? 'bg-red-100 text-red-800'
      : ticket.priority === 'HIGH'
        ? 'bg-orange-100 text-orange-800'
        : ticket.priority === 'MEDIUM'
          ? 'bg-yellow-100 text-yellow-800'
          : 'bg-gray-100 text-gray-800';

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900 flex-1">{ticket.subject}</h1>
          <Badge className={priorityColor}>{ticket.priority}</Badge>
          <Badge className={statusColor}>{ticket.status}</Badge>
        </div>
        <div className="text-sm text-gray-600 space-y-1">
          <p>Ticket #{ticket.ticketNumber}</p>
          <p>Category: {ticket.category}</p>
          {ticket.order?.orderNumber && (
            <p>Order: {ticket.order.orderNumber}</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Conversation</h2>
        <div className="space-y-4">
          {paginatedMessages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg border p-4 ${
                msg.userId === ticket.userId
                  ? 'border-indigo-200 bg-indigo-50'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
                <span>
                  {msg.userId === ticket.userId
                    ? 'You'
                    : 'Support'}
                </span>
                <span>
                  {new Date(msg.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-gray-800 whitespace-pre-line">{msg.message}</p>
            </div>
          ))}
        </div>

        {/* Show more/less toggle for messages */}
        {hasMoreMessages && (
          <div className="flex justify-center pt-4 border-t">
            <button
              onClick={() => {
                setShowAllMessages(!showAllMessages);
                setCurrentPage(1);
              }}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors"
            >
              {showAllMessages ? (
                <>
                  <ChevronUp className="h-4 w-4" />
                  Show Less ({initialMessagesCount} messages)
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  Show All Messages ({ticket.messages.length} total)
                </>
              )}
            </button>
          </div>
        )}

        {/* Pagination for messages */}
        {showAllMessages && totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleReply} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Reply</h2>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Write your response..."
        />
        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Sending...' : 'Send Reply'}
          </button>
        </div>
      </form>

      {/* You May Also Like Section */}
      {relatedTickets.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">You May Also Like</h2>
          {loadingRelated ? (
            <div className="text-center py-4 text-gray-500">Loading related tickets...</div>
          ) : (
            <div className="space-y-3">
              {relatedTickets.map((relatedTicket) => {
                const relatedStatusColor =
                  relatedTicket.status === 'RESOLVED' || relatedTicket.status === 'CLOSED'
                    ? 'bg-green-100 text-green-800'
                    : relatedTicket.status === 'IN_PROGRESS'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-yellow-100 text-yellow-800';

                const relatedPriorityColor =
                  relatedTicket.priority === 'URGENT'
                    ? 'bg-red-100 text-red-800'
                    : relatedTicket.priority === 'HIGH'
                      ? 'bg-orange-100 text-orange-800'
                      : relatedTicket.priority === 'MEDIUM'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800';

                return (
                  <Link
                    key={relatedTicket.id}
                    href={`/customer/support/${relatedTicket.id}`}
                    className="block p-4 rounded-lg border border-gray-200 dark:border-white/10 hover:border-purple-300 dark:hover:border-purple-400 hover:bg-purple-50/80 dark:hover:bg-purple-500/10 transition-all duration-200 cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">{relatedTicket.subject}</h3>
                        <p className="text-sm text-gray-500 mt-1">Ticket #{relatedTicket.ticketNumber}</p>
                        {relatedTicket.category && (
                          <p className="text-xs text-gray-400 mt-1">Category: {relatedTicket.category}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <div className="flex gap-2">
                          <Badge className={relatedPriorityColor} variant="outline">
                            {relatedTicket.priority}
                          </Badge>
                          <Badge className={relatedStatusColor} variant="outline">
                            {relatedTicket.status}
                          </Badge>
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(relatedTicket.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Helpful Feature Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <HelpCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-blue-900 mb-1">About "Helpful" Feature</h3>
            <p className="text-sm text-blue-800">
              The &quot;Helpful&quot; feature is available on <strong>product reviews</strong>, not support tickets. 
              It allows customers to vote on whether a product review was helpful, helping other shoppers make informed decisions. 
              You can find this feature when viewing product reviews on product detail pages.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

