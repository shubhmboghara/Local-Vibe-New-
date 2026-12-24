import { apiRequest } from "./client"
import type { PaginationMeta, SearchResultItem, SearchType } from "@/types/api"

export interface SearchResponse {
  results: SearchResultItem[]
  pagination: PaginationMeta
}

export const searchApi = {
  // Always pass type explicitly because backend defaults omitted type to "posts".
  search: (
    params: { q: string; type: SearchType; page?: number; limit?: number },
    signal?: AbortSignal
  ) =>
    apiRequest<SearchResponse>({
      url: "/search",
      method: "GET",
      params: {
        q: params.q.trim(),
        type: params.type,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
      signal,
    }),
}
