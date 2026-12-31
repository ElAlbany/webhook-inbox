import { useQuery } from "@tanstack/react-query";
import { getEndpoints } from "./api";
import { endpointKeys } from "./queries";

export function useEndpoints() {
  return useQuery({
    queryKey: endpointKeys.lists(),
    queryFn: getEndpoints,
  });
}
