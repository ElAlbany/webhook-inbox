"use client";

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
        <pre className="overflow-x-auto p-5 text-xs leading-6 text-foreground whitespace-pre-wrap break-words">
          {formatValue(value)}
        </pre>
      ) : (
        <p className="p-5 text-sm text-muted-foreground">{emptyMessage}</p>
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

      <DataSection title="Request body" value={event.body} />
    </div>
  );
}
