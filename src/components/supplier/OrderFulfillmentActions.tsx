'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Package, Truck, CheckCircle2 } from 'lucide-react';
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

interface OrderFulfillmentActionsProps {
  orderId: string;
  currentStatus: string;
}

export function OrderFulfillmentActions({ orderId, currentStatus }: OrderFulfillmentActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showShipDialog, setShowShipDialog] = useState(false);
  const [shipData, setShipData] = useState({
    trackingNumber: '',
    carrier: '',
    notes: '',
  });

  const handleMarkProcessing = () => {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/orders/${orderId}/fulfill`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fulfillmentStatus: 'PROCESSING',
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to update order status');
          return;
        }

        toast.success('Order marked as processing');
        router.refresh();
      } catch (err) {
        console.error('Update order error:', err);
        toast.error('An unexpected error occurred');
      }
    });
  };

  const handleMarkShipped = () => {
    if (!shipData.trackingNumber.trim()) {
      toast.error('Tracking number is required');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/orders/${orderId}/ship`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            trackingNumber: shipData.trackingNumber.trim(),
            carrier: shipData.carrier.trim() || undefined,
            notes: shipData.notes.trim() || undefined,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to mark order as shipped');
          return;
        }

        toast.success('Order marked as shipped');
        setShowShipDialog(false);
        setShipData({ trackingNumber: '', carrier: '', notes: '' });
        router.refresh();
      } catch (err) {
        console.error('Ship order error:', err);
        toast.error('An unexpected error occurred');
      }
    });
  };

  if (currentStatus === 'DELIVERED' || currentStatus === 'CANCELLED') {
    return null;
  }

  return (
    <>
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-indigo-900 mb-4">Fulfillment Actions</h3>
        <div className="flex items-center gap-3">
          {currentStatus === 'PENDING' && (
            <Button onClick={handleMarkProcessing} disabled={isPending}>
              <Package className="mr-2 h-4 w-4" />
              Mark as Processing
            </Button>
          )}
          {currentStatus === 'PROCESSING' && (
            <Button onClick={() => setShowShipDialog(true)} disabled={isPending}>
              <Truck className="mr-2 h-4 w-4" />
              Mark as Shipped
            </Button>
          )}
        </div>
      </div>

      <Dialog open={showShipDialog} onOpenChange={setShowShipDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Order as Shipped</DialogTitle>
            <DialogDescription>
              Add tracking information for this shipment
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="trackingNumber">Tracking Number *</Label>
              <Input
                id="trackingNumber"
                value={shipData.trackingNumber}
                onChange={(e) => setShipData((prev) => ({ ...prev, trackingNumber: e.target.value }))}
                placeholder="e.g., TRACK123456789"
                disabled={isPending}
              />
            </div>
            <div>
              <Label htmlFor="carrier">Carrier</Label>
              <Input
                id="carrier"
                value={shipData.carrier}
                onChange={(e) => setShipData((prev) => ({ ...prev, carrier: e.target.value }))}
                placeholder="e.g., FedEx, UPS, DHL"
                disabled={isPending}
              />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={shipData.notes}
                onChange={(e) => setShipData((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional shipping notes (optional)"
                disabled={isPending}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowShipDialog(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={handleMarkShipped} disabled={isPending}>
              <Truck className="mr-2 h-4 w-4" />
              {isPending ? 'Shipping...' : 'Mark as Shipped'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

