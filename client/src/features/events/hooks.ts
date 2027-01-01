import { useQuery } from "@tanstack/react-query";
import { getEvents } from "./api";
import { eventKeys } from "./queries";

export function useEvents(page = 1, limit = 5) {
  return useQuery({
    queryKey: [...eventKeys.lists(), page, limit],
    queryFn: () => getEvents(page, limit),
  });
}
