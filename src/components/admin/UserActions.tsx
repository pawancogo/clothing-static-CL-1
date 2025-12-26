'use client';

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "./ConfirmDialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

async function callEndpoint(
  path: string,
  body?: Record<string, string>
): Promise<{ success: boolean; message?: string }> {
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body ?? {}),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      success: false,
      message: data.error || "Request failed",
    };
  }

  return {
    success: true,
    message: data.message || "Success",
  };
}

export function UserActions({
  userId,
  isBlocked,
  disabled = false,
}: {
  userId: string;
  isBlocked: boolean;
  disabled?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [reason, setReason] = useState("");

  const handleBlock = () => {
    setShowBlockModal(true);
  };

  const handleUnblock = () => {
    startTransition(async () => {
      const endpoint = `/api/admin/users/${userId}/unblock`;
      const result = await callEndpoint(endpoint);

      if (!result.success) {
        toast.error(result.message || "Failed to unblock user");
        return;
      }

      toast.success(result.message || "User unblocked successfully");
      setTimeout(() => window.location.reload(), 500);
    });
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const confirmBlock = () => {
    if (!reason.trim()) {
      toast.error("Reason is required");
      return;
    }

    startTransition(async () => {
      const endpoint = `/api/admin/users/${userId}/block`;
      const result = await callEndpoint(endpoint, { reason: reason.trim() });

      if (!result.success) {
        toast.error(result.message || "Failed to block user");
        setShowBlockModal(false);
        setReason("");
        return;
      }

      toast.success(result.message || "User blocked successfully");
      setShowBlockModal(false);
      setReason("");
      setTimeout(() => window.location.reload(), 500);
    });
  };

  const confirmDelete = () => {
    startTransition(async () => {
      const endpoint = `/api/admin/users/${userId}/delete`;
      const result = await callEndpoint(endpoint, { reason: reason.trim() || "No reason provided" });

      if (!result.success) {
        toast.error(result.message || "Failed to delete user");
        setShowDeleteModal(false);
        setReason("");
        return;
      }

      toast.success(result.message || "User deleted successfully");
      setShowDeleteModal(false);
      setReason("");
      setTimeout(() => window.location.reload(), 500);
    });
  };

  return (
    <>
      <div className="flex gap-2">
        {!isBlocked ? (
          <Button
            type="button"
            onClick={handleBlock}
            disabled={disabled || isPending}
            variant="outline"
            size="sm"
            className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100"
          >
            {isPending ? "Processing..." : "Block"}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={handleUnblock}
            disabled={disabled || isPending}
            variant="outline"
            size="sm"
            className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
          >
            {isPending ? "Processing..." : "Unblock"}
          </Button>
        )}
        <Button
          type="button"
          onClick={handleDelete}
          disabled={disabled || isPending}
          variant="destructive"
          size="sm"
        >
          {isPending ? "Processing..." : "Delete"}
        </Button>
      </div>

      {/* Block Confirmation Dialog */}
      <ConfirmDialog
        open={showBlockModal}
        onOpenChange={(open) => {
          setShowBlockModal(open);
          if (!open) setReason("");
        }}
        onConfirm={confirmBlock}
        title="Block User"
        description="Please provide a reason for blocking this user. This action will prevent the user from accessing their account."
        confirmText="Block User"
        cancelText="Cancel"
        variant="warning"
      >
        <div className="space-y-2">
          <Label htmlFor="block-reason">Reason for blocking</Label>
          <Textarea
            id="block-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Enter reason for blocking this user..."
          />
        </div>
      </ConfirmDialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={showDeleteModal}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setReason("");
        }}
        onConfirm={confirmDelete}
        title="Delete User"
        description="Are you sure you want to permanently delete this user? This action cannot be undone. All user data will be permanently removed."
        confirmText="Delete User"
        cancelText="Cancel"
        variant="danger"
      >
        <div className="space-y-2">
          <Label htmlFor="delete-reason">Reason for deletion (optional)</Label>
          <Textarea
            id="delete-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Enter reason for deleting this user (optional)..."
          />
        </div>
      </ConfirmDialog>
    </>
  );
}

