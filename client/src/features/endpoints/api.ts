import { apiRequest } from "@/lib/api/client";

import type {
  CreateEndpointRequest,
  CreateEndpointResponse,
  EndpointsResponse,
  UpdateEndpointStatusRequest,
  UpdateEndpointStatusResponse,
} from "./types";

export async function getEndpoints(): Promise<EndpointsResponse> {
  return apiRequest<EndpointsResponse>("/api/endpoints");
}

export async function createEndpoint(
  data: CreateEndpointRequest,
): Promise<CreateEndpointResponse> {
  return apiRequest<CreateEndpointResponse>("/api/endpoints", {
    method: "POST",
    body: data,
  });
}

export async function updateEndpointStatus(
  endpointId: string,
  data: UpdateEndpointStatusRequest,
): Promise<UpdateEndpointStatusResponse> {
  return apiRequest<UpdateEndpointStatusResponse>(
    `/api/endpoints/${endpointId}/status`,
    {
      method: "PATCH",
      body: data,
    },
  );
}

export async function deleteEndpoint(
  endpointId: string,
): Promise<{ success: boolean; message: string }> {
  return apiRequest<{ success: boolean; message: string }>(
    `/api/endpoints/${endpointId}`,
    {
      method: "DELETE",
    },
  );
}
