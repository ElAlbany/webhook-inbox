export interface Endpoint {
  _id: string;
  name: string;
  isActive: boolean;
  lastReceivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EndpointsResponse {
  success: boolean;
  data: Endpoint[];
}
