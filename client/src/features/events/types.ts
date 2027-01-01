export interface Event {
  _id: string;
  userId: string;
  endpointId: string;
  requestId: string;
  method: string;
  headers: Record<string, unknown>;
  query: Record<string, unknown>;
  body: unknown;
  rawBody: string | null;
  contentType: string | null;
  sizeBytes: number;
  receivedAt: string;
}

export interface EventsPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EventsResponse {
  success: boolean;
  data: Event[];
  pagination: EventsPagination;
}

export interface EventResponse {
  success: boolean;
  data: Event;
}
