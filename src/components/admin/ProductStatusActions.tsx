'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CheckCircle2,
  XCircle,
  Archive,
  Clock,
  AlertCircle,
  Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/index';

interface ProductStatusActionsProps {
  productId: string;
  currentStatus: string;
  disabled?: boolean;
}

export function ProductStatusActions({
  productId,
  currentStatus,
  disabled = false,
}: ProductStatusActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [pendingRejectStatus, setPendingRejectStatus] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>(currentStatus);

  // Sync selectedStatus with currentStatus when it changes (after refresh)
  useEffect(() => {
    setSelectedStatus(currentStatus);
  }, [currentStatus]);

  const handleStatusChange = async (newStatus: string, reason?: string) => {
    if (newStatus === currentStatus && !reason) {
      // If same status and no reason, just reset selection
      setSelectedStatus(currentStatus);
      return;
    }

    // If rejecting, show dialog for reason
    if (newStatus === 'REJECTED' && !reason) {
      setPendingRejectStatus('REJECTED');
      setShowRejectDialog(true);
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/products/${productId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: newStatus,
            reason: reason || undefined,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to update product status');
          // Reset selection on error
          setSelectedStatus(currentStatus);
          return;
        }

        toast.success(data.message || 'Product status updated successfully', {
          duration: 5000,
          closeButton: true,
        });
        router.refresh();
      } catch (error) {
        console.error('Update status error:', error);
        toast.error('An unexpected error occurred');
        // Reset selection on error
        setSelectedStatus(currentStatus);
      }
    });
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    const statusToReject = pendingRejectStatus || 'REJECTED';
    handleStatusChange(statusToReject, rejectReason);
    setShowRejectDialog(false);
    setRejectReason('');
    setPendingRejectStatus(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'REJECTED':
        return <XCircle className="h-4 w-4" />;
      case 'ARCHIVED':
        return <Archive className="h-4 w-4" />;
      case 'PENDING_APPROVAL':
        return <Clock className="h-4 w-4" />;
      case 'DRAFT':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };


  return (
    <>
      <div className="space-y-4">
        <div>
          <Label htmlFor="status-select">Change Status</Label>
          <Select
            value={selectedStatus}
            onValueChange={(value) => {
              setSelectedStatus(value);
              handleStatusChange(value);
            }}
            disabled={isPending || disabled}
          >
            <SelectTrigger id="status-select" className="w-full">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="APPROVED">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Approved</span>
                </div>
              </SelectItem>
              <SelectItem value="PENDING_APPROVAL">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-yellow-600" />
                  <span>Pending Approval</span>
                </div>
              </SelectItem>
              <SelectItem value="REJECTED">
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  <span>Rejected</span>
                </div>
              </SelectItem>
              <SelectItem value="DRAFT">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <span>Draft</span>
                </div>
              </SelectItem>
              <SelectItem value="ARCHIVED">
                <div className="flex items-center gap-2">
                  <Archive className="h-4 w-4 text-gray-600" />
                  <span>Archived</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Reject Reason Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Product</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this product. This will help the supplier understand why the product was not approved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="reject-reason">Rejection Reason *</Label>
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Product images are low quality, Missing required information, Violates content policy..."
                rows={4}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectReason('');
                setPendingRejectStatus(null);
                // Reset selection to current status
                setSelectedStatus(currentStatus);
              }}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReject}
              disabled={isPending || !rejectReason.trim()}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isPending ? 'Rejecting...' : 'Reject Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

