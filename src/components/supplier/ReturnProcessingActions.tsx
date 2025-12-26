'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

const returnStatusOptions = [
  'APPROVED',
  'PICKUP_SCHEDULED',
  'PICKED_UP',
  'RECEIVED',
  'PROCESSING',
  'REFUNDED',
  'CANCELLED',
] as const;

const refundStatusOptions = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] as const;

interface ReturnProcessingActionsProps {
  returnId: string;
  status: string;
  refundStatus: string;
  refundAmount?: number | null;
}

export function ReturnProcessingActions({
  returnId,
  status,
  refundStatus,
  refundAmount,
}: ReturnProcessingActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

  const [approveState, setApproveState] = useState({
    refundAmount: refundAmount ? refundAmount.toString() : '',
    notes: '',
  });

  const [rejectReason, setRejectReason] = useState('');

  const [statusUpdate, setStatusUpdate] = useState({
    status: '',
    refundStatus: '',
    refundAmount: refundAmount ? refundAmount.toString() : '',
    notes: '',
  });

  const handleApprove = () => {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/returns/${returnId}/approve`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refundAmount: approveState.refundAmount ? Number(approveState.refundAmount) : undefined,
            notes: approveState.notes || undefined,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to approve return');
          return;
        }

        toast.success('Return approved');
        setApproveDialogOpen(false);
        router.refresh();
      } catch (error) {
        console.error('Approve return error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast.error('Rejection reason is required');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/returns/${returnId}/reject`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reason: rejectReason.trim() }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to reject return');
          return;
        }

        toast.success('Return rejected');
        setRejectDialogOpen(false);
        router.refresh();
      } catch (error) {
        console.error('Reject return error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleStatusUpdate = () => {
    if (!statusUpdate.status && !statusUpdate.refundStatus && !statusUpdate.refundAmount) {
      toast.error('Please select a status or refund update');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/returns/${returnId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: statusUpdate.status || undefined,
            refundStatus: statusUpdate.refundStatus || undefined,
            refundAmount: statusUpdate.refundAmount ? Number(statusUpdate.refundAmount) : undefined,
            notes: statusUpdate.notes || undefined,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error || 'Failed to update return');
          return;
        }

        toast.success('Return updated');
        setStatusDialogOpen(false);
        router.refresh();
      } catch (error) {
        console.error('Update return error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <>
      {status === 'PENDING' && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm space-y-3">
          <h3 className="text-lg font-semibold text-indigo-900">Pending approval</h3>
          <p className="text-sm text-indigo-700">
            Approve or reject this return request to continue with processing.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => setApproveDialogOpen(true)}
              disabled={isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Approve Return
            </Button>
            <Button
              onClick={() => setRejectDialogOpen(true)}
              disabled={isPending}
              variant="outline"
              className="text-red-600 border-red-200 hover:text-red-700"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject Return
            </Button>
          </div>
        </div>
      )}

      {status !== 'PENDING' && status !== 'REJECTED' && status !== 'CANCELLED' && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Update return status</h3>
              <p className="text-sm text-gray-500">
                Move this return forward, update refund status, or adjust refund amount.
              </p>
            </div>
            <Button variant="outline" onClick={() => setStatusDialogOpen(true)} disabled={isPending}>
              <ArrowRight className="mr-2 h-4 w-4" />
              Update Status
            </Button>
          </div>
        </div>
      )}

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Return</DialogTitle>
            <DialogDescription>
              Confirm approval and optionally set the refund amount.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="approve-refund-amount">Refund Amount (₹)</Label>
              <Input
                id="approve-refund-amount"
                type="number"
                min="0"
                step="0.01"
                value={approveState.refundAmount}
                onChange={(e) =>
                  setApproveState((prev) => ({ ...prev, refundAmount: e.target.value }))
                }
                placeholder="Optional"
              />
            </div>
            <div>
              <Label htmlFor="approve-notes">Notes</Label>
              <Input
                id="approve-notes"
                value={approveState.notes}
                onChange={(e) => setApproveState((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Optional notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isPending}>
              {isPending ? 'Approving...' : 'Approve Return'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Return</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this return request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="reject-reason">Reason *</Label>
              <Input
                id="reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why this return is being rejected"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              onClick={handleReject}
              disabled={isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {isPending ? 'Rejecting...' : 'Reject Return'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Return</DialogTitle>
            <DialogDescription>
              Update the return status, refund status, or refund amount.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Status</Label>
              <Select
                value={statusUpdate.status}
                onValueChange={(value) => setStatusUpdate((prev) => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={`Current: ${status}`} />
                </SelectTrigger>
                <SelectContent>
                  {returnStatusOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option.replace(/_/g, ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Refund Status</Label>
              <Select
                value={statusUpdate.refundStatus}
                onValueChange={(value) => setStatusUpdate((prev) => ({ ...prev, refundStatus: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={`Current: ${refundStatus}`} />
                </SelectTrigger>
                <SelectContent>
                  {refundStatusOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option.replace(/_/g, ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status-refund-amount">Refund Amount (₹)</Label>
              <Input
                id="status-refund-amount"
                type="number"
                min="0"
                step="0.01"
                value={statusUpdate.refundAmount}
                onChange={(e) =>
                  setStatusUpdate((prev) => ({ ...prev, refundAmount: e.target.value }))
                }
                placeholder="Optional"
              />
            </div>

            <div>
              <Label htmlFor="status-notes">Notes</Label>
              <Input
                id="status-notes"
                value={statusUpdate.notes}
                onChange={(e) => setStatusUpdate((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Optional notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={isPending}>
              {isPending ? 'Updating...' : 'Update Return'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

