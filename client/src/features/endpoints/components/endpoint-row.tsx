import type { Endpoint } from "../types";

interface EndpointRowProps {
  endpoint: Endpoint;
}

export function EndpointRow({ endpoint }: EndpointRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4 last:border-b-0">
      <div className="min-w-0">
        <h3 className="truncate text-sm font-medium">{endpoint.name}</h3>

        <p className="mt-1 text-xs text-muted-foreground">
          Created {new Date(endpoint.createdAt).toLocaleString()}
        </p>
      </div>

      <div className="flex items-center gap-4">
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
      </div>
    </div>
  );
}
