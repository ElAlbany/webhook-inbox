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

export interface CreateEndpointRequest {
  name: string;
}

export interface CreateEndpointResponse {
  success: boolean;
  message: string;
  data: {
    endpoint: Endpoint;
    token: string;
  };
}

export interface UpdateEndpointStatusRequest {
  isActive: boolean;
}

export interface UpdateEndpointStatusResponse {
  success: boolean;
  message: string;
  data: Pick<Endpoint, "_id" | "name" | "isActive">;
}
