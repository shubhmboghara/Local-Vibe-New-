export interface ApiEnvelope<T> {
  statusCode: number
  data: T
  message: string
  success: boolean
}

export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages?: number
}

export type UserRole = "user" | "admin"
export type UserStatus = "active" | "banned" | "suspended"

export interface UserSummary {
  _id: string
  name: string
  avatar?: string | null
  banner?: string | null
  neighborhood?: string
  city?: string
  state?: string
  bio?: string
  email?: string
  role?: UserRole
  status?: UserStatus
}

export interface User {
  _id: string
  name: string
  email: string
  phoneNumber?: string | null
  state: string
  city: string
  neighborhood: string
  avatar?: string | null
  banner?: string | null
  bio?: string | null
  role: UserRole
  status: UserStatus
  bannedReason?: string | null
  isEmailVerified?: boolean
  pendingEmail?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface Post {
  _id: string
  author: UserSummary
  content?: string
  media?: string[]
  createdAt: string
  updatedAt?: string
}

export const EVENT_CATEGORIES = [
  "Community",
  "Sports",
  "Education",
  "Festival",
  "Charity",
] as const

export type EventCategory = (typeof EVENT_CATEGORIES)[number]

export interface CommunityEvent {
  _id: string
  author: UserSummary
  title: string
  description: string
  date: string
  startTime: string
  endTime: string
  venue: string
  location?: string | null
  maxParticipants?: number
  registrationLink?: string | null
  banner?: string | null
  organizer?: string | null
  category: EventCategory
  createdAt: string
  updatedAt?: string
}

export const POLL_DURATIONS = [
  "1 Day",
  "3 Days",
  "7 Days",
  "30 Days",
] as const

export type PollDuration = (typeof POLL_DURATIONS)[number]

export interface PollOption {
  _id?: string
  text: string
  votes: string[]
}

export interface Poll {
  _id: string
  author: UserSummary
  question: string
  options: PollOption[]
  duration: PollDuration
  allowMultipleVotes: boolean
  expiresAt?: string
  totalVotes: number
  createdAt: string
  updatedAt?: string
  userVoted?: boolean
}

export interface PollResults {
  question: string
  options: Array<{ text: string; votes: number }>
  totalVotes: number
  expiresAt?: string
}

export interface CommentItem {
  _id: string
  post: string | { _id: string; content?: string; title?: string; question?: string } | null
  onModel?: "Post" | "Event" | "Poll"
  author: UserSummary
  content: string
  createdAt: string
  updatedAt?: string
}

export type SavedItem =
  | (Post & { id: string; type: "post"; savedAt: string })
  | (CommunityEvent & { id: string; type: "event"; savedAt: string })
  | (Poll & { id: string; type: "poll"; savedAt: string })

export type SearchType = "users" | "posts" | "events" | "polls"

export type SearchResultItem =
  | (UserSummary & { type: "user" })
  | (Post & { type: "post" })
  | (CommunityEvent & { type: "event" })
  | (Poll & { type: "poll" })

export interface AdminDashboardData {
  stats: {
    totalUsers: number
    activeUsers: number
    bannedUsers: number
    verifiedUsers: number
    totalPosts: number
    totalEvents: number
    totalPolls: number
    totalComments: number
    totalLikes: number
  }
  topNeighborhoods: Array<{
    _id: string
    count: number
    city?: string
  }>
  recentUsers: User[]
  recentPosts: Post[]
  recentEvents: CommunityEvent[]
}

export interface AdminUserDetail {
  user: User
  counts: {
    posts: number
    events: number
    polls: number
    comments: number
  }
}
