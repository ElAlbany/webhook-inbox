"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useEvent } from "@/features/events/hooks";

function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }

  if (typeof value === "string") {
    return value;
  }

  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

function decodeBase64Utf8(value: string): string {
  const binaryString = atob(value);

  const bytes = Uint8Array.from(binaryString, (character) =>
    character.charCodeAt(0),
  );

  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

interface DataSectionProps {
  title: string;
  value: unknown;
  emptyMessage?: string;
}

function DataSection({
  title,
  value,
  emptyMessage = "No data available.",
}: DataSectionProps) {
  const hasData =
    value !== null &&
    value !== undefined &&
    (typeof value !== "object" || Object.keys(value).length > 0);

  return (
    <section className="border border-border bg-surface">
      <div className="border-b border-border px-5 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>

      {hasData ? (
        <pre className="overflow-x-auto p-5 text-xs leading-6 text-foreground whitespace-pre-wrap wrap-break-word">
          {formatValue(value)}
        </pre>
      ) : (
        <p className="p-5 text-sm text-muted-foreground">{emptyMessage}</p>
      )}
    </section>
  );
}

interface RawBodySectionProps {
  rawBody: string | null;
}

function RawBodySection({ rawBody }: RawBodySectionProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );

  let decodedBody: string | null = null;
  let decodeError = false;

  if (rawBody !== null) {
    try {
      decodedBody = decodeBase64Utf8(rawBody);
    } catch {
      decodeError = true;
    }
  }

  async function handleCopy() {
    if (decodedBody === null) {
      return;
    }

    try {
      await navigator.clipboard.writeText(decodedBody);
      setCopyStatus("success");
    } catch {
      setCopyStatus("error");
    }
  }

  return (
    <section className="border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h2 className="text-sm font-semibold">Raw request body</h2>

        {decodedBody !== null && (
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs font-medium text-accent transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            Copy raw body
          </button>
        )}
      </div>

      {rawBody === null ? (
        <p className="p-5 text-sm text-muted-foreground">
          No raw request body was captured.
        </p>
      ) : decodeError ? (
        <p className="p-5 text-sm text-danger">
          Unable to decode this request body as UTF-8. It may contain binary
          data or invalid Base64.
        </p>
      ) : decodedBody === "" ? (
        <p className="p-5 text-sm text-muted-foreground">
          The request body was empty.
        </p>
      ) : (
        <pre className="overflow-x-auto p-5 text-xs leading-6 text-foreground whitespace-pre-wrap wrap-break-word">
          {decodedBody}
        </pre>
      )}

      {copyStatus === "success" && (
        <p
          role="status"
          className="border-t border-border px-5 py-2 text-xs text-accent"
        >
          Raw request body copied.
        </p>
      )}

      {copyStatus === "error" && (
        <p
          role="status"
          className="border-t border-border px-5 py-2 text-xs text-danger"
        >
          Unable to copy. Check your browser clipboard permissions.
        </p>
      )}
    </section>
  );
}

export default function EventDetailsPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  const eventQuery = useEvent(eventId);

  if (eventQuery.isPending) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        Loading event details...
      </p>
    );
  }

  if (eventQuery.isError) {
    return (
      <div className="space-y-4 p-6">
        <Link href="/events" className="text-sm text-accent hover:underline">
          ← Back to events
        </Link>

        <div>
          <p className="text-sm text-danger">Unable to load this event.</p>

          <button
            type="button"
            onClick={() => eventQuery.refetch()}
            className="mt-3 text-sm text-accent underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const event = eventQuery.data.data;

  return (
    <div className="space-y-6 p-6">
      <div>
        <Link
          href="/events"
          className="text-sm text-muted-foreground hover:text-accent"
        >
          ← Back to events
        </Link>

        <div className="mt-4">
          <h1 className="text-2xl font-semibold">Event details</h1>

          <p className="mt-1 break-all text-sm text-muted-foreground">
            Request ID: {event.requestId}
          </p>
        </div>
      </div>

      <section className="border border-border bg-surface p-5">
        <h2 className="text-base font-semibold">Request information</h2>

        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">HTTP method</p>
            <p className="mt-1 text-sm font-medium">{event.method}</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Endpoint ID</p>
            <p className="mt-1 break-all text-sm font-medium">
              {event.endpointId}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Received at</p>
            <p className="mt-1 text-sm font-medium">
              {new Date(event.receivedAt).toLocaleString()}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Content type</p>
            <p className="mt-1 break-all text-sm font-medium">
              {event.contentType ?? "Unknown"}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Payload size</p>
            <p className="mt-1 text-sm font-medium">
              {event.sizeBytes.toLocaleString()} bytes
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Event ID</p>
            <p className="mt-1 break-all text-sm font-medium">{event._id}</p>
          </div>
        </div>
      </section>

      <DataSection title="Request headers" value={event.headers} />

      <DataSection title="Query parameters" value={event.query} />

      <DataSection title="Parsed request body" value={event.body} />

      <RawBodySection rawBody={event.rawBody} />
    </div>
  );
}
