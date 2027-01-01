"use client";

import { useState } from "react";

import { useEndpoints } from "@/features/endpoints/hooks";
import { EndpointRow } from "@/features/endpoints/components/endpoint-row";
import { CreateEndpointForm } from "@/features/endpoints/components/create-endpoint-form";
import { EndpointCreatedSuccess } from "@/features/endpoints/components/endpoint-created-success";

import type { CreateEndpointResponse } from "@/features/endpoints/types";

export default function EndpointsPage() {
  const endpointsQuery = useEndpoints();

  const [createdEndpoint, setCreatedEndpoint] =
    useState<CreateEndpointResponse | null>(null);

  if (endpointsQuery.isPending) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Loading endpoints...</p>
    );
  }

  if (endpointsQuery.isError) {
    return (
      <div className="p-6">
        <p className="text-sm text-danger">Unable to load endpoints.</p>

        <button
          onClick={() => endpointsQuery.refetch()}
          className="mt-3 text-sm text-accent underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const endpoints = endpointsQuery.data.data;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Endpoints</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the endpoints that receive your webhooks.
        </p>
      </div>

      {createdEndpoint && (
        <EndpointCreatedSuccess
          response={createdEndpoint}
          onDismiss={() => setCreatedEndpoint(null)}
        />
      )}

      <section className="border border-border bg-surface p-5">
        <h2 className="text-base font-semibold">Create a new endpoint</h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Create an endpoint to start receiving webhook requests.
        </p>

        <div className="mt-4">
          <CreateEndpointForm onCreated={setCreatedEndpoint} />
        </div>
      </section>

      <div className="border border-border bg-surface px-5">
        {endpoints.length === 0 ? (
          <div className="py-12 text-center">
            <h2 className="text-base font-medium">No endpoints yet</h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Create your first endpoint to start receiving webhooks.
            </p>
          </div>
        ) : (
          <div>
            {endpoints.map((endpoint) => (
              <EndpointRow key={endpoint._id} endpoint={endpoint} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
