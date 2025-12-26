'use client';

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { OnboardingStatus, OrgStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./ConfirmDialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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

export function OrganizationActions({
  organizationId,
  onboardingStatus,
  status,
  disabled = false,
}: {
  organizationId: string;
  onboardingStatus: OnboardingStatus;
  status: OrgStatus;
  disabled?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showReactivateModal, setShowReactivateModal] = useState(false);
  const [reason, setReason] = useState("");

  const handleApprove = () => {
    startTransition(async () => {
      const endpoint = `/api/admin/suppliers/${organizationId}/approve`;
      const result = await callEndpoint(endpoint);

      if (!result.success) {
        toast.error(result.message || "Failed to approve organization");
        return;
      }

      toast.success(result.message || "Organization approved successfully");
      window.dispatchEvent(new Event('pagechange'));
      setTimeout(() => window.location.reload(), 500);
    });
  };

  const handleReject = () => {
    if (!reason.trim()) {
      toast.error("Reason is required");
      return;
    }

    startTransition(async () => {
      const endpoint = `/api/admin/suppliers/${organizationId}/reject`;
      const result = await callEndpoint(endpoint, { reason: reason.trim() });

      if (!result.success) {
        toast.error(result.message || "Failed to reject organization");
        setShowRejectModal(false);
        setReason("");
        return;
      }

      toast.success(result.message || "Organization rejected");
      setShowRejectModal(false);
      setReason("");
      window.dispatchEvent(new Event('pagechange'));
      setTimeout(() => window.location.reload(), 500);
    });
  };

  const handleSuspend = () => {
    if (!reason.trim()) {
      toast.error("Reason is required");
      return;
    }

    startTransition(async () => {
      const endpoint = `/api/admin/suppliers/${organizationId}/suspend`;
      const result = await callEndpoint(endpoint, { reason: reason.trim() });

      if (!result.success) {
        toast.error(result.message || "Failed to suspend organization");
        setShowSuspendModal(false);
        setReason("");
        return;
      }

      toast.success(result.message || "Organization suspended");
      setShowSuspendModal(false);
      setReason("");
      window.dispatchEvent(new Event('pagechange'));
      setTimeout(() => window.location.reload(), 500);
    });
  };

  const handleReactivate = () => {
    startTransition(async () => {
      const endpoint = `/api/admin/suppliers/${organizationId}/reactivate`;
      const payload = reason.trim() ? { note: reason.trim() } : undefined;
      const result = await callEndpoint(endpoint, payload);

      if (!result.success) {
        toast.error(result.message || "Failed to reactivate organization");
        setShowReactivateModal(false);
        setReason("");
        return;
      }

      toast.success(result.message || "Organization reactivated");
      setShowReactivateModal(false);
      setReason("");
      // Trigger page change event to refresh suppliers table
      window.dispatchEvent(new Event('pagechange'));
      setTimeout(() => window.location.reload(), 500);
    });
  };

  const showApprove = onboardingStatus === "PENDING";
  const showReject = onboardingStatus === "PENDING";
  const showSuspend = onboardingStatus !== "PENDING" && status === "ACTIVE";
  const showReactivate = onboardingStatus !== "PENDING" && status === "SUSPENDED";

  return (
    <>
      <div className="flex gap-2">
        {showApprove && (
          <Button
            type="button"
            onClick={() => setShowApproveModal(true)}
            disabled={disabled || isPending}
            variant="outline"
            size="sm"
            className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
          >
            {isPending ? "Processing..." : "Approve"}
          </Button>
        )}
        {showReject && (
          <Button
            type="button"
            onClick={() => setShowRejectModal(true)}
            disabled={disabled || isPending}
            variant="destructive"
            size="sm"
          >
            Reject
          </Button>
        )}
        {showSuspend && (
          <Button
            type="button"
            onClick={() => setShowSuspendModal(true)}
            disabled={disabled || isPending}
            variant="outline"
            size="sm"
            className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100"
          >
            Suspend
          </Button>
        )}
        {showReactivate && (
          <Button
            type="button"
            onClick={() => setShowReactivateModal(true)}
            disabled={disabled || isPending}
            variant="outline"
            size="sm"
            className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
          >
            Reactivate
          </Button>
        )}
      </div>

      {/* Approve Confirmation Dialog */}
      <ConfirmDialog
        open={showApproveModal}
        onOpenChange={setShowApproveModal}
        onConfirm={handleApprove}
        title="Approve Organization"
        description="Are you sure you want to approve this organization? This will activate their account."
        confirmText="Approve"
        cancelText="Cancel"
        variant="info"
      />

      {/* Reject Confirmation Dialog */}
      <ConfirmDialog
        open={showRejectModal}
        onOpenChange={(open) => {
          setShowRejectModal(open);
          if (!open) setReason("");
        }}
        onConfirm={handleReject}
        title="Reject Organization"
        description="Please provide a reason for rejecting this organization."
        confirmText="Reject"
        cancelText="Cancel"
        variant="danger"
      >
        <div className="space-y-2">
          <Label htmlFor="reject-reason">Reason for rejection</Label>
          <Textarea
            id="reject-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Enter reason for rejecting this organization..."
          />
        </div>
      </ConfirmDialog>

      {/* Suspend Confirmation Dialog */}
      <ConfirmDialog
        open={showSuspendModal}
        onOpenChange={(open) => {
          setShowSuspendModal(open);
          if (!open) setReason("");
        }}
        onConfirm={handleSuspend}
        title="Suspend Organization"
        description="Please provide a reason for suspending this organization."
        confirmText="Suspend"
        cancelText="Cancel"
        variant="warning"
      >
        <div className="space-y-2">
          <Label htmlFor="suspend-reason">Reason for suspension</Label>
          <Textarea
            id="suspend-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Enter reason for suspending this organization..."
          />
        </div>
      </ConfirmDialog>

      {/* Reactivate Confirmation Dialog */}
      <ConfirmDialog
        open={showReactivateModal}
        onOpenChange={(open) => {
          setShowReactivateModal(open);
          if (!open) setReason("");
        }}
        onConfirm={handleReactivate}
        title="Reactivate Organization"
        description="Are you sure you want to reactivate this organization? You can add an optional note."
        confirmText="Reactivate"
        cancelText="Cancel"
        variant="info"
      >
        <div className="space-y-2">
          <Label htmlFor="reactivate-note">Optional note</Label>
          <Textarea
            id="reactivate-note"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Enter optional note for reactivation..."
          />
        </div>
      </ConfirmDialog>
    </>
  );
}


