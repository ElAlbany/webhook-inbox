"use client";

import { useState } from "react";

import { useCreateEndpoint } from "../hooks";
import type { CreateEndpointResponse } from "../types";

interface CreateEndpointFormProps {
  onCreated: (response: CreateEndpointResponse) => void;
}

export function CreateEndpointForm({ onCreated }: CreateEndpointFormProps) {
  const [name, setName] = useState("");

  const createEndpointMutation = useCreateEndpoint();

  function handleSubmit(
    event: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0],
  ) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    createEndpointMutation.mutate(
      { name: trimmedName },
      {
        onSuccess: (response) => {
          setName("");
          onCreated(response);
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4">
        <div>
          <label
            htmlFor="endpoint-name"
            className="mb-2 block text-sm font-medium"
          >
            Endpoint name
          </label>

          <input
            id="endpoint-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Production Webhook"
            maxLength={100}
            required
            disabled={createEndpointMutation.isPending}
            className="w-full border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-accent disabled:opacity-50"
          />

          <p className="mt-1 text-xs text-muted-foreground">
            Choose a descriptive name (maximum 100 characters).
          </p>
        </div>

        {createEndpointMutation.isError && (
          <p role="alert" className="text-sm text-danger">
            {createEndpointMutation.error.message ||
              "Unable to create endpoint. Please try again."}
          </p>
        )}

        <button
          type="submit"
          disabled={createEndpointMutation.isPending || !name.trim()}
          className="bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {createEndpointMutation.isPending ? "Creating..." : "Create endpoint"}
        </button>
      </div>
    </form>
  );
}
