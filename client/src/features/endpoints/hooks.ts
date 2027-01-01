import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEndpoint,
  deleteEndpoint,
  getEndpoints,
  updateEndpointStatus,
} from "./api";
import { endpointKeys } from "./queries";
import type {
  CreateEndpointRequest,
  UpdateEndpointStatusRequest,
} from "./types";

export function useEndpoints() {
  return useQuery({
    queryKey: endpointKeys.lists(),
    queryFn: getEndpoints,
  });
}

export function useCreateEndpoint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateEndpointRequest) => createEndpoint(data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: endpointKeys.lists(),
      });
    },
  });
}

export function useUpdateEndpointStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      endpointId,
      data,
    }: {
      endpointId: string;
      data: UpdateEndpointStatusRequest;
    }) => updateEndpointStatus(endpointId, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: endpointKeys.lists(),
      });
    },
  });
}

export function useDeleteEndpoint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (endpointId: string) => deleteEndpoint(endpointId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: endpointKeys.lists(),
      });
    },
  });
}
