import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createEndpoint, getEndpoints } from "./api";
import { endpointKeys } from "./queries";
import type { CreateEndpointRequest } from "./types";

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
