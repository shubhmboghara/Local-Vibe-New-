import { apiRequest } from "./client"
import type { PaginationMeta, SavedItem } from "@/types/api"

export interface SavedFeedResponse {
  items: SavedItem[]
  pagination: PaginationMeta
}

export const bookmarksApi = {
  toggle: (itemId: string) =>
    apiRequest<{ saved: boolean; message: string }>({
      url: `/bookmark/toggle/${itemId}`,
      method: "POST",
    }),

  getSavedIds: (signal?: AbortSignal) =>
    apiRequest<{ ids: string[] }>({
      url: "/bookmark/ids",
      method: "GET",
      signal,
    }),

  getSavedFeed: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<SavedFeedResponse>({
      url: "/bookmark/feed",
      method: "GET",
      params: { page, limit },
      signal,
    }),
}
