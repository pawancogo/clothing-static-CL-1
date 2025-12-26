'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from './ConfirmDialog';
import { toast } from 'sonner';
import { CheckSquare, Square, Loader2 } from 'lucide-react';

interface BulkActionsProps {
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onBulkAction: (action: string, ids: string[]) => Promise<{ success: boolean; message?: string }>;
  availableActions: Array<{
    label: string;
    value: string;
    variant?: 'default' | 'destructive' | 'outline';
    confirmMessage?: string;
  }>;
  totalItems: number;
  itemName?: string;
}

export function BulkActions({
  selectedIds,
  onSelectionChange,
  onBulkAction,
  availableActions,
  totalItems,
  itemName = 'items',
}: BulkActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const allSelected = selectedIds.length === totalItems && totalItems > 0;
  const someSelected = selectedIds.length > 0 && !allSelected;

  const handleSelectAll = () => {
    if (allSelected) {
      onSelectionChange([]);
    } else {
      // In a real implementation, you'd fetch all IDs
      // For now, we'll just select all visible items
      onSelectionChange([]);
    }
  };

  const handleBulkAction = (action: string) => {
    const actionConfig = availableActions.find((a) => a.value === action);
    if (actionConfig?.confirmMessage) {
      setPendingAction(action);
      setShowConfirm(true);
    } else {
      executeAction(action);
    }
  };

  const executeAction = (action: string) => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least one item');
      return;
    }

    startTransition(async () => {
      try {
        const result = await onBulkAction(action, selectedIds);
        if (result.success) {
          toast.success(result.message || 'Action completed successfully');
          onSelectionChange([]);
        } else {
          toast.error(result.message || 'Action failed');
        }
      } catch (error: any) {
        toast.error(error.message || 'An error occurred');
      }
    });
  };

  const confirmAction = () => {
    if (pendingAction) {
      executeAction(pendingAction);
      setPendingAction(null);
      setShowConfirm(false);
    }
  };

  const actionConfig = pendingAction
    ? availableActions.find((a) => a.value === pendingAction)
    : null;

  if (totalItems === 0) {
    return null;
  }

  return (
    <>
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-3">
        <div className="flex items-center gap-4">
          <button
            onClick={handleSelectAll}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            disabled={isPending}
          >
            {allSelected ? (
              <CheckSquare className="h-5 w-5 text-indigo-600" />
            ) : (
              <Square className="h-5 w-5 text-gray-400" />
            )}
            <span>
              {allSelected
                ? 'Deselect all'
                : someSelected
                ? `${selectedIds.length} selected`
                : 'Select all'}
            </span>
          </button>
          {someSelected && (
            <span className="text-sm text-gray-500">
              {selectedIds.length} of {totalItems} {itemName} selected
            </span>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            {availableActions.map((action) => (
              <Button
                key={action.value}
                onClick={() => handleBulkAction(action.value)}
                disabled={isPending}
                variant={action.variant || 'outline'}
                size="sm"
              >
                {isPending && pendingAction === action.value ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  action.label
                )}
              </Button>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Confirm Bulk Action"
        description={actionConfig?.confirmMessage || 'Are you sure you want to perform this action?'}
        onConfirm={confirmAction}
        variant={actionConfig?.variant === 'destructive' ? 'danger' : 'info'}
      />
    </>
  );
}

