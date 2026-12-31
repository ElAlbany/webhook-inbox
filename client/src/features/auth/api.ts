import { apiRequest, setCsrfToken, clearCsrfToken } from "@/lib/api/client";

import type {
  AuthResponse,
  Credentials,
  CsrfResponse,
  CurrentUserResponse,
  MessageResponse,
} from "./types";

export async function getCsrfToken(): Promise<void> {
  const response = await apiRequest<CsrfResponse>("/api/auth/csrf");

  setCsrfToken(response.csrfToken);
}

export function getCurrentUser(): Promise<CurrentUserResponse> {
  return apiRequest<CurrentUserResponse>("/api/auth/me");
}

export function register(credentials: Credentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: credentials,
  });
}

export async function login(credentials: Credentials): Promise<AuthResponse> {
  await getCsrfToken();

  const response = await apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: credentials,
  });

  await getCsrfToken();

  return response;
}

export async function logout(): Promise<MessageResponse> {
  const response = await apiRequest<MessageResponse>("/api/auth/logout", {
    method: "POST",
  });

  clearCsrfToken();

  return response;
}
