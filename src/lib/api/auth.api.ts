import { apiRequest } from "./client"
import type { User } from "@/types/api"

export interface RegisterPayload {
  name: string
  email: string
  password: string
  state: string
  city: string
  neighborhood: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface VerifyOtpPayload {
  email: string
  otp: string
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiRequest<{ user: User }>({
      url: "/auth/register",
      method: "POST",
      data: payload,
    }),

  login: (payload: LoginPayload) =>
    apiRequest<{ user: User; accessToken?: string; refreshToken?: string }>({
      url: "/auth/login",
      method: "POST",
      data: payload,
    }),

  verifyOtp: (payload: VerifyOtpPayload) =>
    apiRequest<{ user: User }>({
      url: "/auth/verify-otp",
      method: "POST",
      data: payload,
    }),

  resendOtp: (email: string) =>
    apiRequest<Record<string, never>>({
      url: "/auth/resend-otp",
      method: "POST",
      data: { email },
    }),

  logout: () =>
    apiRequest<Record<string, never>>({
      url: "/auth/logout",
      method: "POST",
    }),

  refreshToken: () =>
    apiRequest<{ accessToken?: string; refreshToken?: string }>({
      url: "/auth/refresh-token",
      method: "POST",
      data: {},
    }),
}
