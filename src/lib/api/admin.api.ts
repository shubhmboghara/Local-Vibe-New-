import { apiRequest } from "./client"
import type {
  AdminDashboardData,
  AdminUserDetail,
  CommentItem,
  CommunityEvent,
  EventCategory,
  PaginationMeta,
  Poll,
  Post,
  User,
  UserRole,
  UserStatus,
} from "@/types/api"

export interface AdminUsersParams {
  page?: number
  limit?: number
  search?: string
  role?: UserRole | "all"
  status?: UserStatus | "all"
  neighborhood?: string
}

export interface AdminContentParams {
  page?: number
  limit?: number
  search?: string
}

export interface AdminEventsParams extends AdminContentParams {
  category?: EventCategory | "all"
}

export const adminApi = {
  getDashboard: (signal?: AbortSignal) =>
    apiRequest<AdminDashboardData>({
      url: "/admin/dashboard",
      method: "GET",
      signal,
    }),

  getUsers: (params: AdminUsersParams, signal?: AbortSignal) =>
    apiRequest<{ users: User[]; pagination: Required<PaginationMeta> }>({
      url: "/admin/users",
      method: "GET",
      params,
      signal,
    }),

  getUserDetail: (userId: string, signal?: AbortSignal) =>
    apiRequest<AdminUserDetail>({
      url: `/admin/users/${userId}`,
      method: "GET",
      signal,
    }),

  updateUserRole: (userId: string, role: UserRole) =>
    apiRequest<{ user: User }>({
      url: `/admin/users/${userId}/role`,
      method: "PATCH",
      data: { role },
    }),

  updateUserStatus: (userId: string, status: UserStatus, reason?: string) =>
    apiRequest<{ user: User }>({
      url: `/admin/users/${userId}/status`,
      method: "PATCH",
      data: { status, reason },
    }),

  verifyUserEmail: (userId: string) =>
    apiRequest<{ user: User }>({
      url: `/admin/users/${userId}/verify-email`,
      method: "PATCH",
    }),

  deleteUser: (userId: string, cascade = true) =>
    apiRequest<{ message: string }>({
      url: `/admin/users/${userId}`,
      method: "DELETE",
      params: { cascade: String(cascade) },
    }),

  getPosts: (params: AdminContentParams, signal?: AbortSignal) =>
    apiRequest<{ posts: Post[]; pagination: Required<PaginationMeta> }>({
      url: "/admin/posts",
      method: "GET",
      params,
      signal,
    }),

  deletePost: (postId: string, reason?: string) =>
    apiRequest<{ message: string }>({
      url: `/admin/posts/${postId}`,
      method: "DELETE",
      data: reason ? { reason } : {},
    }),

  getEvents: (params: AdminEventsParams, signal?: AbortSignal) =>
    apiRequest<{ events: CommunityEvent[]; pagination: Required<PaginationMeta> }>({
      url: "/admin/events",
      method: "GET",
      params,
      signal,
    }),

  deleteEvent: (eventId: string, reason?: string) =>
    apiRequest<{ message: string }>({
      url: `/admin/events/${eventId}`,
      method: "DELETE",
      data: reason ? { reason } : {},
    }),

  getPolls: (params: AdminContentParams, signal?: AbortSignal) =>
    apiRequest<{ polls: Poll[]; pagination: Required<PaginationMeta> }>({
      url: "/admin/polls",
      method: "GET",
      params,
      signal,
    }),

  endPoll: (pollId: string) =>
    apiRequest<{ poll: Poll }>({
      url: `/admin/polls/${pollId}/end`,
      method: "PATCH",
    }),

  deletePoll: (pollId: string, reason?: string) =>
    apiRequest<{ message: string }>({
      url: `/admin/polls/${pollId}`,
      method: "DELETE",
      data: reason ? { reason } : {},
    }),

  getComments: (params: AdminContentParams, signal?: AbortSignal) =>
    apiRequest<{ comments: CommentItem[]; pagination: Required<PaginationMeta> }>({
      url: "/admin/comments",
      method: "GET",
      params,
      signal,
    }),

  deleteComment: (commentId: string, reason?: string) =>
    apiRequest<{ message: string }>({
      url: `/admin/comments/${commentId}`,
      method: "DELETE",
      data: reason ? { reason } : {},
    }),
}
