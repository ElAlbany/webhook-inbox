"use client";

import { useState } from "react";

import type { Endpoint } from "../types";
import { useDeleteEndpoint, useUpdateEndpointStatus } from "../hooks";

interface EndpointRowProps {
  endpoint: Endpoint;
}

export function EndpointRow({ endpoint }: EndpointRowProps) {
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  const updateStatusMutation = useUpdateEndpointStatus();
  const deleteMutation = useDeleteEndpoint();

  function handleStatusToggle() {
    updateStatusMutation.mutate({
      endpointId: endpoint._id,
      data: {
        isActive: !endpoint.isActive,
      },
    });
  }

  function handleDelete() {
    deleteMutation.mutate(endpoint._id, {
      onSuccess: () => {
        setShowDeleteConfirmation(false);
      },
    });
  }

  const isUpdating = updateStatusMutation.isPending;
  const isDeleting = deleteMutation.isPending;
  const isBusy = isUpdating || isDeleting;

  return (
    <div className="border-b border-border py-4 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium">{endpoint.name}</h3>

          <p className="mt-1 text-xs text-muted-foreground">
            Created {new Date(endpoint.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span
            className={`text-xs font-medium ${
              endpoint.isActive ? "text-success" : "text-muted-foreground"
            }`}
          >
            <span className="mr-1.5">●</span>
            {endpoint.isActive ? "Active" : "Inactive"}
          </span>

          <span className="text-xs text-muted-foreground">
            Last received:{" "}
            {endpoint.lastReceivedAt
              ? new Date(endpoint.lastReceivedAt).toLocaleString()
              : "Never"}
          </span>

          <button
            type="button"
            onClick={handleStatusToggle}
            disabled={isBusy}
            aria-label={`${endpoint.isActive ? "Deactivate" : "Activate"} ${endpoint.name}`}
            className="border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUpdating
              ? "Updating..."
              : endpoint.isActive
                ? "Deactivate"
                : "Activate"}
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteConfirmation(true)}
            disabled={isBusy || showDeleteConfirmation}
            className="border border-danger/50 px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>

      {showDeleteConfirmation && (
        <div className="mt-4 border border-danger/30 bg-background p-3">
          <p className="text-sm font-medium">
            Delete &quot;{endpoint.name}&quot;?
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            This action cannot be undone. Are you sure you want to delete this
            endpoint?
          </p>

          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-danger px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Confirm deletion"}
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteConfirmation(false)}
              disabled={isDeleting}
              className="px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {updateStatusMutation.isError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {updateStatusMutation.error.message ||
            "Unable to update endpoint status. Please try again."}
        </p>
      )}

      {deleteMutation.isError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {deleteMutation.error.message ||
            "Unable to delete endpoint. Please try again."}
        </p>
      )}
    </div>
  );
}
