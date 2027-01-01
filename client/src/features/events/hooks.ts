import { useQuery } from "@tanstack/react-query";

import { getEvent, getEvents } from "./api";
import { eventKeys } from "./queries";

export function useEvents(page = 1, limit = 5) {
  return useQuery({
    queryKey: [...eventKeys.lists(), page, limit],
    queryFn: () => getEvents(page, limit),
  });
}

export function useEvent(eventId: string) {
  return useQuery({
    queryKey: eventKeys.detail(eventId),
    queryFn: () => getEvent(eventId),
    enabled: Boolean(eventId),
  });
}
