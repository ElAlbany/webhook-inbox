import { apiRequest } from "@/lib/api/client";
import type { EndpointsResponse } from "./types";

export async function getEndpoints(): Promise<EndpointsResponse> {
  return apiRequest<EndpointsResponse>("/api/endpoints");
}
