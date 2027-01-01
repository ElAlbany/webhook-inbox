"use client";

import { useState } from "react";

import { useEvents } from "@/features/events/hooks";
import { EventRow } from "@/features/events/components/event-row";

const PAGE_SIZE = 20;

export default function EventsPage() {
  const [page, setPage] = useState(1);

  const eventsQuery = useEvents(page, PAGE_SIZE);

  if (eventsQuery.isPending) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Loading events...</p>
    );
  }

  if (eventsQuery.isError) {
    return (
      <div className="p-6">
        <p className="text-sm text-danger">Unable to load events.</p>

        <button
          type="button"
          onClick={() => eventsQuery.refetch()}
          className="mt-3 text-sm text-accent underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const { data: events, pagination } = eventsQuery.data;

  const totalPages = Math.max(pagination.totalPages, 1);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Events</h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Inspect webhook requests received by your endpoints.
        </p>
      </div>

      <section className="border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">Received events</h2>

            <p className="mt-1 text-xs text-muted-foreground">
              {pagination.total.toLocaleString()} total events
            </p>
          </div>

          <span className="text-xs text-muted-foreground">
            Showing {events.length} of {pagination.total}
          </span>
        </div>

        {events.length === 0 ? (
          <div className="py-16 text-center">
            <h3 className="text-base font-medium">No events yet</h3>

            <p className="mt-2 text-sm text-muted-foreground">
              Send a webhook request to one of your active endpoints to see it
              appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border px-5">
            {events.map((event) => (
              <EventRow key={event._id} event={event} />
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => current - 1)}
              disabled={page <= 1}
              className="border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= totalPages}
              className="border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
