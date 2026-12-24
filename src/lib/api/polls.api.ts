import { apiRequest } from "./client"
import type { PaginationMeta, Poll, PollDuration, PollResults } from "@/types/api"

export interface PollsListResponse {
  polls: Poll[]
  pagination: PaginationMeta
}

export interface CreatePollPayload {
  question: string
  options: string[]
  duration: PollDuration
  allowMultipleVotes: boolean
}

export const pollsApi = {
  getFeed: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<PollsListResponse>({
      url: "/polls/feed",
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getMyPolls: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<PollsListResponse>({
      url: "/polls/my-polls",
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getUserPolls: (userId: string, page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<PollsListResponse>({
      url: `/polls/user/${userId}`,
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getPollById: (pollId: string, signal?: AbortSignal) =>
    apiRequest<Poll>({
      url: `/polls/${pollId}`,
      method: "GET",
      signal,
    }),

  getResults: (pollId: string, signal?: AbortSignal) =>
    apiRequest<PollResults>({
      url: `/polls/results/${pollId}`,
      method: "GET",
      signal,
    }),

  createPoll: (payload: CreatePollPayload) =>
    apiRequest<Poll>({
      url: "/polls/create",
      method: "POST",
      data: payload,
    }),

  vote: (pollId: string, optionIndex: number) =>
    apiRequest<Poll>({
      url: `/polls/vote/${pollId}`,
      method: "POST",
      data: { optionIndex },
    }),

  deletePoll: (pollId: string) =>
    apiRequest<Record<string, never>>({
      url: `/polls/delete/${pollId}`,
      method: "DELETE",
    }),
}
