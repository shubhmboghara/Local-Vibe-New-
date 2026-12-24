import { apiRequest } from "./client"
import type { User, UserSummary } from "@/types/api"

export interface UpdateProfilePayload {
  name?: string
  bio?: string
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

export interface ForgotPasswordConfirmPayload {
  email: string
  otp: string
  newPassword: string
}

export const usersApi = {
  // Backend returns req.user directly (not nested in { user }).
  getCurrentUser: (signal?: AbortSignal) =>
    apiRequest<User>({
      url: "/users/current-user",
      method: "GET",
      signal,
    }),

  getMyProfile: (signal?: AbortSignal) =>
    apiRequest<{ user: User }>({
      url: "/users/profile/me",
      method: "GET",
      signal,
    }),

  getUserProfile: (userId: string, signal?: AbortSignal) =>
    apiRequest<{ user: User }>({
      url: `/users/profile/${userId}`,
      method: "GET",
      signal,
    }),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiRequest<{ user: User }>({
      url: "/users/profile",
      method: "PUT",
      data: payload,
    }),

  uploadAvatar: (file: File) => {
    const formData = new FormData()
    formData.append("avatar", file)
    return apiRequest<{ user: User }>({
      url: "/users/upload-avatar",
      method: "POST",
      data: formData,
      headers: { "Content-Type": "multipart/form-data" },
    })
  },

  deleteAvatar: () =>
    apiRequest<{ user: User }>({
      url: "/users/delete-avatar",
      method: "DELETE",
    }),

  uploadBanner: (file: File) => {
    const formData = new FormData()
    formData.append("banner", file)
    return apiRequest<{ user: User }>({
      url: "/users/upload-banner",
      method: "POST",
      data: formData,
      headers: { "Content-Type": "multipart/form-data" },
    })
  },

  // Note: backend deleteBannerService deletes from Cloudinary without clearing DB user.banner or returning user.
  deleteBanner: () =>
    apiRequest<{ user?: User }>({
      url: "/users/delete-banner",
      method: "DELETE",
    }),

  changeEmailRequest: (newEmail: string) =>
    apiRequest<Record<string, never>>({
      url: "/users/change-email-request",
      method: "POST",
      data: { newEmail },
    }),

  changeEmailConfirm: (otp: string) =>
    apiRequest<{ user: User }>({
      url: "/users/change-email-confirm",
      method: "POST",
      data: { otp },
    }),

  forgotPasswordRequest: (email: string) =>
    apiRequest<Record<string, never>>({
      url: "/users/forgot-password-request",
      method: "POST",
      data: { email },
    }),

  forgotPasswordConfirm: (payload: ForgotPasswordConfirmPayload) =>
    apiRequest<Record<string, never>>({
      url: "/users/forgot-password-confirm",
      method: "POST",
      data: payload,
    }),

  changePassword: (payload: ChangePasswordPayload) =>
    apiRequest<Record<string, never>>({
      url: "/users/change-password",
      method: "PUT",
      data: payload,
    }),

  getPhone: (signal?: AbortSignal) =>
    apiRequest<{ phoneNumber: string | null | undefined }>({
      url: "/users/phone",
      method: "GET",
      signal,
    }),

  savePhone: (phoneNumber: string) =>
    apiRequest<{ user: User }>({
      url: "/users/phone",
      method: "POST",
      data: { phoneNumber },
    }),

  deletePhone: () =>
    apiRequest<{ user: User }>({
      url: "/users/phone",
      method: "DELETE",
    }),

  // Follow endpoints (/api/follow)
  followUser: (userId: string) =>
    apiRequest<Record<string, never>>({
      url: `/follow/${userId}`,
      method: "POST",
    }),

  unfollowUser: (userId: string) =>
    apiRequest<Record<string, never>>({
      url: `/follow/${userId}`,
      method: "DELETE",
    }),

  getFollowers: (userId: string, page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<{ followers: UserSummary[] }>({
      url: `/follow/followers/${userId}`,
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getFollowing: (userId: string, page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<{ following: UserSummary[] }>({
      url: `/follow/following/${userId}`,
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getFollowCounts: (userId: string, signal?: AbortSignal) =>
    apiRequest<{ followerCount: number; followingCount: number }>({
      url: `/follow/counts/${userId}`,
      method: "GET",
      signal,
    }),
}
