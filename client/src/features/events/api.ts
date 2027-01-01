import { apiRequest } from "@/lib/api/client";

import type { EventResponse, EventsResponse } from "./types";

export async function getEvents(page = 1, limit = 5): Promise<EventsResponse> {
  return apiRequest<EventsResponse>(`/api/events?page=${page}&limit=${limit}`);
}

export async function getEvent(eventId: string): Promise<EventResponse> {
  return apiRequest<EventResponse>(`/api/events/${eventId}`);
}
