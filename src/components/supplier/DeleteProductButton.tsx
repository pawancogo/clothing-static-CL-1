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

interface DeleteProductButtonProps {
  productId: string;
  productName: string;
  variant?: 'button' | 'icon';
}

export function DeleteProductButton({ productId, productName, variant = 'button' }: DeleteProductButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showDialog, setShowDialog] = useState(false);

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/supplier/products/${productId}`, {
          method: 'DELETE',
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to delete product');
          return;
        }

        toast.success('Product deleted successfully');
        router.push('/supplier/products');
        router.refresh();
      } catch (error) {
        console.error('Delete product error:', error);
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
          Delete Product
        </Button>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{productName}</strong>? This action cannot be undone.
              The product will be permanently removed from your catalog.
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
              {isPending ? 'Deleting...' : 'Delete Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


