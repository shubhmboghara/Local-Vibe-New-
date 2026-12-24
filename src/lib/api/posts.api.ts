import { apiRequest } from "./client"
import type { PaginationMeta, Post } from "@/types/api"

export interface FeedPostsResponse {
  posts: Post[]
  totalposts: number
}

export interface UserPostsResponse {
  posts: Post[]
  pagination: PaginationMeta
}

export interface CreatePostPayload {
  content?: string
  media?: File[]
  onUploadProgress?: (percent: number) => void
}

export interface UpdatePostPayload {
  content?: string
  mediaToRemove?: string[]
  media?: File[]
  onUploadProgress?: (percent: number) => void
}

export const postsApi = {
  getFeed: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<FeedPostsResponse>({
      url: "/post/feed",
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getMyPosts: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<UserPostsResponse>({
      url: "/post/my-posts",
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getUserPosts: (userId: string, page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<UserPostsResponse>({
      url: `/post/user/${userId}`,
      method: "GET",
      params: { page, limit },
      signal,
    }),

  createPost: ({ content, media, onUploadProgress }: CreatePostPayload) => {
    const formData = new FormData()
    if (content && content.trim().length > 0) {
      formData.append("content", content.trim())
    }
    if (media?.length) {
      media.slice(0, 5).forEach((file) => {
        formData.append("media", file)
      })
    }

    return apiRequest<Post>({
      url: "/post/create",
      method: "POST",
      data: formData,
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onUploadProgress
        ? (event) => {
            if (event.total) {
              onUploadProgress(Math.round((event.loaded * 100) / event.total))
            }
          }
        : undefined,
    })
  },

  updatePost: (
    postId: string,
    { content, mediaToRemove, media, onUploadProgress }: UpdatePostPayload
  ) => {
    const formData = new FormData()
    if (content !== undefined) {
      formData.append("content", content)
    }
    if (mediaToRemove?.length) {
      mediaToRemove.forEach((url) => {
        formData.append("mediaToRemove", url)
      })
    }
    if (media?.length) {
      media.forEach((file) => {
        formData.append("media", file)
      })
    }

    return apiRequest<Post>({
      url: `/post/${postId}`,
      method: "PUT",
      data: formData,
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onUploadProgress
        ? (event) => {
            if (event.total) {
              onUploadProgress(Math.round((event.loaded * 100) / event.total))
            }
          }
        : undefined,
    })
  },

  deletePost: (postId: string) =>
    apiRequest<Record<string, never>>({
      url: `/post/delete/${postId}`,
      method: "DELETE",
    }),
}
