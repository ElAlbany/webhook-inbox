"use client";

import { useEndpoints } from "@/features/endpoints/hooks";
import { useEvents } from "@/features/events/hooks";

import { Activity, Radio, Webhook } from "lucide-react";
import { StatCard } from "@/features/dashboard/components/stat-card";

import { EventRow } from "@/features/events/components/event-row";

import Link from "next/link";
import { Plus } from "lucide-react";

export default function DashboardPage() {
  const endpointsQuery = useEndpoints();
  const eventsQuery = useEvents(1, 5);

  if (endpointsQuery.isPending || eventsQuery.isPending) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Loading dashboard...</p>
    );
  }

  if (endpointsQuery.isError || eventsQuery.isError) {
    return (
      <div className="p-6">
        <p className="text-sm text-danger">Unable to load dashboard data.</p>
        <button
          onClick={() => {
            endpointsQuery.refetch();
            eventsQuery.refetch();
          }}
          className="mt-3 text-sm text-accent underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const endpoints = endpointsQuery.data.data;
  const events = eventsQuery.data.data;

  const totalEndpoints = endpoints.length;
  const activeEndpoints = endpoints.filter(
    (endpoint) => endpoint.isActive,
  ).length;
  const totalEvents = eventsQuery.data.pagination.total;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            An overview of your webhook activity.
          </p>
        </div>

        <Link
          href="/endpoints"
          className="inline-flex items-center gap-2 bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
        >
          <Plus size={16} />
          Create endpoint
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total endpoints"
          value={totalEndpoints}
          icon={Webhook}
          description="All endpoints created"
        />

        <StatCard
          title="Active endpoints"
          value={activeEndpoints}
          icon={Radio}
          description="Currently accepting webhooks"
        />

        <StatCard
          title="Total events"
          value={totalEvents}
          icon={Activity}
          description="Webhook events captured"
        />
      </section>

      <section className="border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Recent events</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Your latest webhook deliveries.
            </p>
          </div>

          <Link
            href="/events"
            className="text-sm text-accent transition-colors hover:underline"
          >
            View all
          </Link>
        </div>

        {events.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium">No events yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Events will appear here when your endpoints receive webhooks.
            </p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-border">
            {events.map((event) => (
              <EventRow key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
