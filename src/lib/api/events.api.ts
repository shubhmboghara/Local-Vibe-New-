import { apiRequest } from "./client"
import type { CommunityEvent, EventCategory, PaginationMeta } from "@/types/api"

export interface EventsListResponse {
  events: CommunityEvent[]
  pagination: PaginationMeta
}

export interface EventFormPayload {
  title: string
  description: string
  date: string
  startTime: string
  endTime: string
  venue: string
  category: EventCategory
  location?: string
  maxParticipants?: number | string
  registrationLink?: string
  organizer?: string
  banner?: File | null
}

function toEventFormData(payload: Partial<EventFormPayload>): FormData {
  const formData = new FormData()
  if (payload.title !== undefined) formData.append("title", payload.title)
  if (payload.description !== undefined) formData.append("description", payload.description)
  if (payload.date !== undefined) formData.append("date", payload.date)
  if (payload.startTime !== undefined) formData.append("startTime", payload.startTime)
  if (payload.endTime !== undefined) formData.append("endTime", payload.endTime)
  if (payload.venue !== undefined) formData.append("venue", payload.venue)
  if (payload.category !== undefined) formData.append("category", payload.category)
  if (payload.location !== undefined && payload.location.trim() !== "") {
    formData.append("location", payload.location.trim())
  }
  if (payload.maxParticipants !== undefined && String(payload.maxParticipants).trim() !== "") {
    formData.append("maxParticipants", String(Number(payload.maxParticipants) || 0))
  }
  if (payload.registrationLink !== undefined && payload.registrationLink.trim() !== "") {
    formData.append("registrationLink", payload.registrationLink.trim())
  }
  if (payload.organizer !== undefined && payload.organizer.trim() !== "") {
    formData.append("organizer", payload.organizer.trim())
  }
  if (payload.banner instanceof File) {
    formData.append("banner", payload.banner)
  }
  return formData
}

export const eventsApi = {
  getFeed: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<EventsListResponse>({
      url: "/events/feed",
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getMyEvents: (page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<EventsListResponse>({
      url: "/events/my-events",
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getUserEvents: (userId: string, page = 1, limit = 20, signal?: AbortSignal) =>
    apiRequest<EventsListResponse>({
      url: `/events/user/${userId}`,
      method: "GET",
      params: { page, limit },
      signal,
    }),

  getEventById: (eventId: string, signal?: AbortSignal) =>
    apiRequest<CommunityEvent>({
      url: `/events/${eventId}`,
      method: "GET",
      signal,
    }),

  createEvent: (payload: EventFormPayload) =>
    apiRequest<CommunityEvent>({
      url: "/events/create",
      method: "POST",
      data: toEventFormData(payload),
      headers: { "Content-Type": "multipart/form-data" },
    }),

  updateEvent: (eventId: string, payload: Partial<EventFormPayload>) =>
    apiRequest<CommunityEvent>({
      url: `/events/update/${eventId}`,
      method: "PUT",
      data: toEventFormData(payload),
      headers: { "Content-Type": "multipart/form-data" },
    }),

  deleteEvent: (eventId: string) =>
    apiRequest<Record<string, never>>({
      url: `/events/delete/${eventId}`,
      method: "DELETE",
    }),
}
