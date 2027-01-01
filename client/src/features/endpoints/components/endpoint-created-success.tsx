"use client";

import { useState } from "react";
import { CheckCircle2, Copy, AlertTriangle } from "lucide-react";

import type { CreateEndpointResponse } from "../types";

interface EndpointCreatedSuccessProps {
  response: CreateEndpointResponse;
  onDismiss: () => void;
}

export function EndpointCreatedSuccess({
  response,
  onDismiss,
}: EndpointCreatedSuccessProps) {
  const [copied, setCopied] = useState<"url" | "token" | null>(null);
  const [copyError, setCopyError] = useState(false);

  const { endpoint, token } = response.data;

  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

  const webhookUrl = `${apiUrl}/api/webhooks/incoming/${token}`;

  async function handleCopy(value: string, type: "url" | "token") {
    try {
      await navigator.clipboard.writeText(value);

      setCopied(type);
      setCopyError(false);

      window.setTimeout(() => {
        setCopied(null);
      }, 2000);
    } catch {
      setCopyError(true);
      setCopied(null);
    }
  }

  return (
    <section className="border border-success/30 bg-surface p-5">
      <div className="flex items-center gap-2">
        <CheckCircle2 size={20} className="text-success" />

        <h2 className="text-base font-semibold">
          Endpoint created successfully
        </h2>
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{endpoint.name}</span> is
        ready to receive webhook requests.
      </p>

      <div className="mt-5 space-y-3">
        <div>
          <label className="mb-2 block text-xs font-medium text-muted-foreground">
            Webhook URL
          </label>

          <div className="flex gap-2">
            <input
              type="text"
              value={webhookUrl}
              readOnly
              className="min-w-0 flex-1 border border-border bg-background px-3 py-2 text-xs"
            />

            <button
              type="button"
              onClick={() => handleCopy(webhookUrl, "url")}
              className="inline-flex shrink-0 items-center gap-2 border border-border px-3 py-2 text-xs transition-colors hover:bg-surface-elevated"
            >
              <Copy size={14} />
              {copied === "url" ? "Copied!" : "Copy URL"}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-muted-foreground">
            Webhook token
          </label>

          <div className="flex gap-2">
            <input
              type="text"
              value={token}
              readOnly
              className="min-w-0 flex-1 border border-border bg-background px-3 py-2 text-xs"
            />

            <button
              type="button"
              onClick={() => handleCopy(token, "token")}
              className="inline-flex shrink-0 items-center gap-2 border border-border px-3 py-2 text-xs transition-colors hover:bg-surface-elevated"
            >
              <Copy size={14} />
              {copied === "token" ? "Copied!" : "Copy token"}
            </button>
          </div>
        </div>
      </div>

      {copyError && (
        <p role="alert" className="mt-3 text-xs text-danger">
          Unable to copy automatically. Please select and copy the value
          manually.
        </p>
      )}

      <div className="mt-5 flex gap-2 border border-warning/30 bg-warning/5 p-3">
        <AlertTriangle size={17} className="mt-0.5 shrink-0 text-warning" />

        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">
            Save this token now.
          </span>{" "}
          It is displayed only during creation. You cannot retrieve the raw
          token again later.
        </p>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="mt-4 text-sm text-accent hover:underline"
      >
        Done
      </button>
    </section>
  );
}
