import type { User } from "../types";
import { api } from "./client";

export interface AuthResponse {
  token: string;
  user: User;
}

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/api/auth/login", { email, password }),

  // Public sign-up. The backend always creates an EMPLOYEE account.
  register: (name: string, email: string, password: string, confirmPassword: string) =>
    api.post<AuthResponse>("/api/auth/register", {
      name,
      email,
      password,
      confirm_password: confirmPassword,
    }),

  me: () => api.get<{ user: User }>("/api/auth/me"),
  logout: () => api.post<{ message: string }>("/api/auth/logout"),
};
