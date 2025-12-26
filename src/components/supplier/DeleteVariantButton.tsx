'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface DeleteVariantButtonProps {
  productId: string;
  variantId: string;
  variantName: string;
  variant?: 'button' | 'icon';
}

export function DeleteVariantButton({
  productId,
  variantId,
  variantName,
  variant = 'icon',
}: DeleteVariantButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showDialog, setShowDialog] = useState(false);

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/products/${productId}/variants/${variantId}`, {
          method: 'DELETE',
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to delete variant');
          return;
        }

        toast.success('Variant deleted successfully');
        router.refresh();
        setShowDialog(false);
      } catch (error) {
        console.error('Delete variant error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <>
      {variant === 'icon' ? (
        <Button
          variant="ghost"
          size="sm"
          className="text-red-600 hover:text-red-700 hover:bg-red-50"
          onClick={() => setShowDialog(true)}
          disabled={isPending}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          variant="outline"
          className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          onClick={() => setShowDialog(true)}
          disabled={isPending}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete Variant
        </Button>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Variant</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{variantName}</strong>? This action cannot be undone.
              The variant will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDialog(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? 'Deleting...' : 'Delete Variant'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


