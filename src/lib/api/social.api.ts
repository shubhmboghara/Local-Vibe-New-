import { apiRequest } from "./client"
import type { CommentItem, PaginationMeta } from "@/types/api"

export interface CommentsResponse {
  comments: CommentItem[]
  pagination: PaginationMeta
}

export const socialApi = {
  toggleLike: (itemId: string) =>
    apiRequest<{ liked: boolean; message: string }>({
      url: `/social/like/${itemId}`,
      method: "POST",
    }),

  getLikeCount: (itemId: string, signal?: AbortSignal) =>
    apiRequest<{ count: number }>({
      url: `/social/like/${itemId}/count`,
      method: "GET",
      signal,
    }),

  getLikeStatus: (itemId: string, signal?: AbortSignal) =>
    apiRequest<{ liked: boolean }>({
      url: `/social/like/${itemId}/status`,
      method: "GET",
      signal,
    }),

  addComment: (itemId: string, content: string) =>
    apiRequest<CommentItem>({
      url: `/social/comment/${itemId}`,
      method: "POST",
      data: { content },
    }),

  getComments: (itemId: string, page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<CommentsResponse>({
      url: `/social/comments/${itemId}`,
      method: "GET",
      params: { page, limit },
      signal,
    }),

  deleteComment: (commentId: string) =>
    apiRequest<Record<string, never>>({
      url: `/social/comment/${commentId}`,
      method: "DELETE",
    }),
}
