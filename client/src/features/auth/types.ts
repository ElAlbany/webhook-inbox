export interface User {
  id: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface CurrentUserResponse {
  success: boolean;
  user: User;
}

export interface CsrfResponse {
  success: boolean;
  csrfToken: string;
}

export interface MessageResponse {
  success: boolean;
  message: string;
}
