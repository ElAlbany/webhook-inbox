import Link from "next/link";

import type { Event } from "../types";

interface EventRowProps {
  event: Event;
}

const methodStyles: Record<string, string> = {
  GET: "text-info bg-info/10",
  POST: "text-success bg-success/10",
  PUT: "text-warning bg-warning/10",
  PATCH: "text-accent bg-accent/10",
  DELETE: "text-danger bg-danger/10",
};

export function EventRow({ event }: EventRowProps) {
  const methodStyle =
    methodStyles[event.method.toUpperCase()] ??
    "text-muted-foreground bg-surface-elevated";

  return (
    <Link
      href={`/events/${event._id}`}
      className="group flex flex-wrap items-center justify-between gap-3 py-4 transition-colors hover:bg-surface-elevated/50"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`shrink-0 px-2 py-1 text-xs font-semibold ${methodStyle}`}
        >
          {event.method}
        </span>

        <div className="min-w-0">
          <p className="truncate text-sm font-medium group-hover:text-accent">
            {event.requestId}
          </p>

          <p className="text-xs text-muted-foreground">
            {new Date(event.receivedAt).toLocaleString()}
          </p>
        </div>
      </div>

      <span className="shrink-0 text-xs text-muted-foreground">
        {event.sizeBytes.toLocaleString()} bytes
      </span>
    </Link>
  );
}
