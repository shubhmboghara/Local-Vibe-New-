import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios"
import { getDemoMode } from "./demoState"
import {
  getActiveDemoUser,
  getDemoDb,
  makeDemoId,
  resetDemoDb,
  toUserSummary,
} from "./demoStore"
import type {
  CommentItem,
  CommunityEvent,
  EventCategory,
  Poll,
  PollDuration,
  Post,
  UserRole,
  UserStatus,
} from "@/types/api"

function ok<T>(
  config: InternalAxiosRequestConfig,
  data: T,
  message = "Success",
  status = 200
): AxiosResponse {
  return {
    data: {
      statusCode: status,
      data,
      message,
      success: true,
    },
    status,
    statusText: status === 201 ? "Created" : "OK",
    headers: { "content-type": "application/json" },
    config,
  }
}

function fail(
  config: InternalAxiosRequestConfig,
  status: number,
  message: string
): Promise<never> {
  const response: AxiosResponse = {
    data: {
      statusCode: status,
      data: null,
      message,
      success: false,
      error: [],
    },
    status,
    statusText: "Error",
    headers: { "content-type": "application/json" },
    config,
  }
  return Promise.reject(
    new AxiosError(message, AxiosError.ERR_BAD_REQUEST, config, null, response)
  )
}

function parseBody(data: unknown): Record<string, unknown> {
  if (!data) return {}
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  if (data instanceof FormData) {
    const obj: Record<string, unknown> = {}
    data.forEach((value, key) => {
      if (key in obj) {
        const prev = obj[key]
        obj[key] = Array.isArray(prev) ? [...prev, value] : [prev, value]
      } else {
        obj[key] = value
      }
    })
    return obj
  }
  if (typeof data === "object") return data as Record<string, unknown>
  return {}
}

function fileUrlsFromFormField(field: unknown): string[] {
  if (!field) return []
  const list = Array.isArray(field) ? field : [field]
  return list
    .filter((item): item is File => item instanceof File)
    .map((file) => URL.createObjectURL(file))
}

function paginate<T>(items: T[], page = 1, limit = 20) {
  const safePage = Math.max(1, Number(page) || 1)
  const safeLimit = Math.max(1, Number(limit) || 20)
  const start = (safePage - 1) * safeLimit
  return {
    slice: items.slice(start, start + safeLimit),
    pagination: {
      total: items.length,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(items.length / safeLimit)),
    },
  }
}

function getQuery(config: InternalAxiosRequestConfig): URLSearchParams {
  const params = new URLSearchParams()
  const rawUrl = config.url || ""
  const qIndex = rawUrl.indexOf("?")
  if (qIndex >= 0) {
    new URLSearchParams(rawUrl.slice(qIndex + 1)).forEach((v, k) => params.set(k, v))
  }
  if (config.params && typeof config.params === "object") {
    Object.entries(config.params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) params.set(k, String(v))
    })
  }
  return params
}

function cleanPath(rawUrl?: string): string {
  if (!rawUrl) return "/"
  const withoutBase = rawUrl.replace(/^https?:\/\/[^/]+/, "").replace(/^\/api/, "")
  const pathOnly = withoutBase.split("?")[0]
  return pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`
}

export const demoAxiosAdapter: AxiosAdapter = async (config) => {
  // Subtle latency so loading states remain visible without feeling sluggish.
  await new Promise((resolve) => setTimeout(resolve, 90))

  const role = getDemoMode()
  if (!role) return fail(config, 401, "Demo preview mode is not active.")

  const method = (config.method || "get").toUpperCase()
  const path = cleanPath(config.url)
  const query = getQuery(config)
  const body = parseBody(config.data)
  const db = getDemoDb()
  const currentUser = getActiveDemoUser(role)

  // ---------- AUTH ----------
  if (method === "POST" && path === "/auth/logout") {
    resetDemoDb()
    return ok(config, {}, "Preview session ended.")
  }
  if (method === "POST" && path === "/auth/refresh-token") {
    return ok(config, {}, "Preview token refreshed.")
  }

  // ---------- USERS ----------
  if (method === "GET" && path === "/users/current-user") {
    return ok(config, { ...currentUser }, "Current user fetched successfully")
  }
  if (method === "GET" && path === "/users/profile/me") {
    return ok(config, { user: { ...currentUser } }, "Profile fetched")
  }
  const userProfileMatch = path.match(/^\/users\/profile\/([^/]+)$/)
  if (method === "GET" && userProfileMatch) {
    const found = db.users.find((u) => u._id === userProfileMatch[1])
    if (!found) return fail(config, 404, "User not found")
    return ok(config, { user: { ...found } }, "Profile fetched")
  }
  if (method === "PUT" && path === "/users/profile") {
    if (typeof body.name === "string" && body.name.trim()) currentUser.name = body.name.trim()
    if (typeof body.bio === "string") currentUser.bio = body.bio.trim()
    return ok(config, { user: { ...currentUser } }, "Profile updated (preview)")
  }
  if (method === "POST" && path === "/users/upload-avatar") {
    const urls = fileUrlsFromFormField(body.avatar)
    if (urls[0]) currentUser.avatar = urls[0]
    return ok(config, { user: { ...currentUser } }, "Avatar updated (preview)")
  }
  if (method === "DELETE" && path === "/users/delete-avatar") {
    currentUser.avatar = null
    return ok(config, { user: { ...currentUser } }, "Avatar removed (preview)")
  }
  if (method === "POST" && path === "/users/upload-banner") {
    const urls = fileUrlsFromFormField(body.banner)
    if (urls[0]) currentUser.banner = urls[0]
    return ok(config, { user: { ...currentUser } }, "Banner updated (preview)")
  }
  if (method === "DELETE" && path === "/users/delete-banner") {
    currentUser.banner = null
    return ok(config, { user: { ...currentUser } }, "Banner removed (preview)")
  }
  if (method === "GET" && path === "/users/phone") {
    return ok(config, { phoneNumber: currentUser.phoneNumber ?? null })
  }
  if (method === "POST" && path === "/users/phone") {
    currentUser.phoneNumber = String(body.phoneNumber || "")
    return ok(config, { user: { ...currentUser } }, "Phone saved (preview)")
  }
  if (method === "DELETE" && path === "/users/phone") {
    currentUser.phoneNumber = null
    return ok(config, { user: { ...currentUser } }, "Phone removed (preview)")
  }
  if (method === "PUT" && path === "/users/change-password") {
    return ok(config, {}, "Password updated (preview only — no backend call)")
  }
  if (method === "POST" && path === "/users/change-email-request") {
    return ok(config, {}, "Preview OTP simulated (use 123456)")
  }
  if (method === "POST" && path === "/users/change-email-confirm") {
    return ok(config, { user: { ...currentUser } }, "Email change simulated (preview)")
  }

  // ---------- FOLLOW ----------
  const followCountsMatch = path.match(/^\/follow\/counts\/([^/]+)$/)
  if (method === "GET" && followCountsMatch) {
    const uid = followCountsMatch[1]
    let followerCount = 0
    let followingCount = 0
    db.follows.forEach((edge) => {
      const [follower, following] = edge.split(":")
      if (following === uid) followerCount++
      if (follower === uid) followingCount++
    })
    return ok(config, { followerCount, followingCount })
  }
  const followersMatch = path.match(/^\/follow\/followers\/([^/]+)$/)
  if (method === "GET" && followersMatch) {
    const uid = followersMatch[1]
    const list = [...db.follows]
      .filter((e) => e.endsWith(`:${uid}`))
      .map((e) => e.split(":")[0])
      .map((id) => db.users.find((u) => u._id === id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map(toUserSummary)
    return ok(config, { followers: list })
  }
  const followingMatch = path.match(/^\/follow\/following\/([^/]+)$/)
  if (method === "GET" && followingMatch) {
    const uid = followingMatch[1]
    const list = [...db.follows]
      .filter((e) => e.startsWith(`${uid}:`))
      .map((e) => e.split(":")[1])
      .map((id) => db.users.find((u) => u._id === id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map(toUserSummary)
    return ok(config, { following: list })
  }
  const followToggleMatch = path.match(/^\/follow\/([^/]+)$/)
  if (followToggleMatch && (method === "POST" || method === "DELETE")) {
    const targetId = followToggleMatch[1]
    if (targetId === currentUser._id) return fail(config, 400, "You cannot follow yourself")
    const edge = `${currentUser._id}:${targetId}`
    if (method === "POST") {
      db.follows.add(edge)
      return ok(config, {}, "User followed successfully")
    }
    db.follows.delete(edge)
    return ok(config, {}, "User unfollowed successfully")
  }

  // ---------- POSTS ----------
  if (method === "GET" && path === "/post/feed") {
    const neighborhoodPosts = db.posts.filter(
      (p) => !p.author.neighborhood || p.author.neighborhood === currentUser.neighborhood
    )
    const { slice } = paginate(neighborhoodPosts, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { posts: slice, totalposts: neighborhoodPosts.length })
  }
  if (method === "GET" && path === "/post/my-posts") {
    const mine = db.posts.filter((p) => p.author._id === currentUser._id)
    const { slice, pagination } = paginate(mine, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { posts: slice, pagination })
  }
  const userPostsMatch = path.match(/^\/post\/user\/([^/]+)$/)
  if (method === "GET" && userPostsMatch) {
    const list = db.posts.filter((p) => p.author._id === userPostsMatch[1])
    const { slice, pagination } = paginate(list, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { posts: slice, pagination })
  }
  if (method === "POST" && path === "/post/create") {
    const mediaUrls = fileUrlsFromFormField(body.media)
    const content = typeof body.content === "string" ? body.content.trim() : ""
    if (!content && mediaUrls.length === 0) {
      return fail(config, 400, "Content or media is required")
    }
    const newPost: Post = {
      _id: makeDemoId("demo-post"),
      author: toUserSummary(currentUser),
      content,
      media: mediaUrls,
      createdAt: new Date().toISOString(),
    }
    db.posts.unshift(newPost)
    return ok(config, newPost, "Post created (preview)", 201)
  }
  const deletePostMatch = path.match(/^\/post\/delete\/([^/]+)$/)
  if (method === "DELETE" && deletePostMatch) {
    const idx = db.posts.findIndex((p) => p._id === deletePostMatch[1])
    if (idx === -1) return fail(config, 404, "Post not found")
    db.posts.splice(idx, 1)
    return ok(config, {}, "Post deleted (preview)")
  }
  const updatePostMatch = path.match(/^\/post\/([^/]+)$/)
  if (method === "PUT" && updatePostMatch) {
    const post = db.posts.find((p) => p._id === updatePostMatch[1])
    if (!post) return fail(config, 404, "Post not found")
    const removeRaw = body.mediaToRemove
    const removeList = Array.isArray(removeRaw)
      ? removeRaw.map(String)
      : removeRaw
        ? [String(removeRaw)]
        : []
    post.media = (post.media ?? []).filter((u) => !removeList.includes(u))
    const newUrls = fileUrlsFromFormField(body.media)
    post.media = [...post.media, ...newUrls]
    if (typeof body.content === "string" && body.content.trim()) {
      post.content = body.content.trim()
    }
    post.updatedAt = new Date().toISOString()
    return ok(config, post, "Post updated (preview)")
  }

  // ---------- SOCIAL (LIKES & COMMENTS) ----------
  const likeCountMatch = path.match(/^\/social\/like\/([^/]+)\/count$/)
  if (method === "GET" && likeCountMatch) {
    return ok(config, { count: db.likes.get(likeCountMatch[1])?.size ?? 0 })
  }
  const likeStatusMatch = path.match(/^\/social\/like\/([^/]+)\/status$/)
  if (method === "GET" && likeStatusMatch) {
    return ok(config, { liked: Boolean(db.likes.get(likeStatusMatch[1])?.has(currentUser._id)) })
  }
  const likeToggleMatch = path.match(/^\/social\/like\/([^/]+)$/)
  if (method === "POST" && likeToggleMatch) {
    const itemId = likeToggleMatch[1]
    const set = db.likes.get(itemId) ?? new Set<string>()
    const liked = !set.has(currentUser._id)
    if (liked) set.add(currentUser._id)
    else set.delete(currentUser._id)
    db.likes.set(itemId, set)
    return ok(config, { liked, message: liked ? "Item liked" : "Post unliked" })
  }
  const getCommentsMatch = path.match(/^\/social\/comments\/([^/]+)$/)
  if (method === "GET" && getCommentsMatch) {
    const list = db.comments.filter((c) => {
      const parentId = typeof c.post === "string" ? c.post : c.post?._id
      return parentId === getCommentsMatch[1]
    })
    const { slice, pagination } = paginate(list, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { comments: slice, pagination })
  }
  const addCommentMatch = path.match(/^\/social\/comment\/([^/]+)$/)
  if (method === "POST" && addCommentMatch) {
    const content = typeof body.content === "string" ? body.content.trim() : ""
    if (!content) return fail(config, 400, "Comment content is required")
    const itemId = addCommentMatch[1]
    const newComment: CommentItem = {
      _id: makeDemoId("demo-comment"),
      post: itemId,
      onModel: db.events.some((e) => e._id === itemId)
        ? "Event"
        : db.polls.some((p) => p._id === itemId)
          ? "Poll"
          : "Post",
      author: toUserSummary(currentUser),
      content: content.slice(0, 100),
      createdAt: new Date().toISOString(),
    }
    db.comments.unshift(newComment)
    return ok(config, newComment, "Comment added (preview)", 201)
  }
  const deleteCommentMatch = path.match(/^\/social\/comment\/([^/]+)$/)
  if (method === "DELETE" && deleteCommentMatch) {
    const idx = db.comments.findIndex((c) => c._id === deleteCommentMatch[1])
    if (idx >= 0) db.comments.splice(idx, 1)
    return ok(config, {}, "Comment deleted (preview)")
  }

  // ---------- BOOKMARKS ----------
  if (method === "GET" && path === "/bookmark/ids") {
    const ids = [...(db.bookmarks.get(currentUser._id) ?? new Set<string>())]
    return ok(config, { ids })
  }
  if (method === "GET" && path === "/bookmark/feed") {
    const ids = [...(db.bookmarks.get(currentUser._id) ?? new Set<string>())]
    const items = ids
      .map((id) => {
        const post = db.posts.find((p) => p._id === id)
        if (post) return { ...post, id: post._id, type: "post", savedAt: post.createdAt }
        const evt = db.events.find((e) => e._id === id)
        if (evt) return { ...evt, id: evt._id, type: "event", savedAt: evt.createdAt }
        const poll = db.polls.find((p) => p._id === id)
        if (poll) return { ...poll, id: poll._id, type: "poll", savedAt: poll.createdAt }
        return null
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
    const { slice, pagination } = paginate(items, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { items: slice, pagination })
  }
  const toggleBookmarkMatch = path.match(/^\/bookmark\/toggle\/([^/]+)$/)
  if (method === "POST" && toggleBookmarkMatch) {
    const itemId = toggleBookmarkMatch[1]
    const set = db.bookmarks.get(currentUser._id) ?? new Set<string>()
    const saved = !set.has(itemId)
    if (saved) set.add(itemId)
    else set.delete(itemId)
    db.bookmarks.set(currentUser._id, set)
    return ok(config, { saved, message: saved ? "Saved to bookmarks" : "Removed from bookmarks" })
  }

  // ---------- EVENTS ----------
  if (method === "GET" && path === "/events/feed") {
    const { slice, pagination } = paginate(db.events, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { events: slice, pagination })
  }
  if (method === "GET" && path === "/events/my-events") {
    const mine = db.events.filter((e) => e.author._id === currentUser._id)
    const { slice, pagination } = paginate(mine, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { events: slice, pagination })
  }
  const userEventsMatch = path.match(/^\/events\/user\/([^/]+)$/)
  if (method === "GET" && userEventsMatch) {
    const list = db.events.filter((e) => e.author._id === userEventsMatch[1])
    const { slice, pagination } = paginate(list, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { events: slice, pagination })
  }
  if (method === "POST" && path === "/events/create") {
    const bannerUrls = fileUrlsFromFormField(body.banner)
    const newEvt: CommunityEvent = {
      _id: makeDemoId("demo-event"),
      author: toUserSummary(currentUser),
      title: String(body.title || "Untitled Event"),
      description: String(body.description || ""),
      date: new Date(String(body.date || Date.now())).toISOString(),
      startTime: String(body.startTime || "10:00"),
      endTime: String(body.endTime || "12:00"),
      venue: String(body.venue || "Neighborhood Venue"),
      location: body.location ? String(body.location) : null,
      maxParticipants: Number(body.maxParticipants || 0),
      registrationLink: body.registrationLink ? String(body.registrationLink) : null,
      banner: bannerUrls[0] || null,
      organizer: body.organizer ? String(body.organizer) : currentUser.name,
      category: (body.category as EventCategory) || "Community",
      createdAt: new Date().toISOString(),
    }
    db.events.unshift(newEvt)
    return ok(config, newEvt, "Event created (preview)", 201)
  }
  const updateEventMatch = path.match(/^\/events\/update\/([^/]+)$/)
  if (method === "PUT" && updateEventMatch) {
    const evt = db.events.find((e) => e._id === updateEventMatch[1])
    if (!evt) return fail(config, 404, "Event not found")
    if (body.title) evt.title = String(body.title)
    if (body.description) evt.description = String(body.description)
    if (body.date) evt.date = new Date(String(body.date)).toISOString()
    if (body.startTime) evt.startTime = String(body.startTime)
    if (body.endTime) evt.endTime = String(body.endTime)
    if (body.venue) evt.venue = String(body.venue)
    if (body.category) evt.category = body.category as EventCategory
    if (body.location !== undefined) evt.location = String(body.location) || null
    if (body.organizer !== undefined) evt.organizer = String(body.organizer) || null
    if (body.maxParticipants !== undefined) evt.maxParticipants = Number(body.maxParticipants) || 0
    if (body.registrationLink !== undefined) evt.registrationLink = String(body.registrationLink) || null
    const bannerUrls = fileUrlsFromFormField(body.banner)
    if (bannerUrls[0]) evt.banner = bannerUrls[0]
    return ok(config, evt, "Event updated (preview)")
  }
  const deleteEventMatch = path.match(/^\/events\/delete\/([^/]+)$/)
  if (method === "DELETE" && deleteEventMatch) {
    const idx = db.events.findIndex((e) => e._id === deleteEventMatch[1])
    if (idx >= 0) db.events.splice(idx, 1)
    return ok(config, {}, "Event deleted (preview)")
  }
  const eventDetailMatch = path.match(/^\/events\/([^/]+)$/)
  if (method === "GET" && eventDetailMatch) {
    const evt = db.events.find((e) => e._id === eventDetailMatch[1])
    if (!evt) return fail(config, 404, "Event not found")
    return ok(config, evt)
  }

  // ---------- POLLS ----------
  if (method === "GET" && path === "/polls/feed") {
    const { slice, pagination } = paginate(db.polls, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { polls: slice, pagination })
  }
  if (method === "GET" && path === "/polls/my-polls") {
    const mine = db.polls.filter((p) => p.author._id === currentUser._id)
    const { slice, pagination } = paginate(mine, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { polls: slice, pagination })
  }
  const userPollsMatch = path.match(/^\/polls\/user\/([^/]+)$/)
  if (method === "GET" && userPollsMatch) {
    const list = db.polls.filter((p) => p.author._id === userPollsMatch[1])
    const { slice, pagination } = paginate(list, Number(query.get("page")), Number(query.get("limit")))
    return ok(config, { polls: slice, pagination })
  }
  if (method === "POST" && path === "/polls/create") {
    const opts = Array.isArray(body.options) ? body.options.map(String) : []
    const duration = (body.duration as PollDuration) || "7 Days"
    const daysMap: Record<PollDuration, number> = { "1 Day": 1, "3 Days": 3, "7 Days": 7, "30 Days": 30 }
    const newPoll: Poll = {
      _id: makeDemoId("demo-poll"),
      author: toUserSummary(currentUser),
      question: String(body.question || ""),
      options: opts.map((text, idx) => ({ _id: `opt-${Date.now()}-${idx}`, text, votes: [] })),
      duration,
      allowMultipleVotes: Boolean(body.allowMultipleVotes),
      expiresAt: new Date(Date.now() + (daysMap[duration] || 7) * 86400000).toISOString(),
      totalVotes: 0,
      createdAt: new Date().toISOString(),
    }
    db.polls.unshift(newPoll)
    return ok(config, newPoll, "Poll created (preview)", 201)
  }
  const votePollMatch = path.match(/^\/polls\/vote\/([^/]+)$/)
  if (method === "POST" && votePollMatch) {
    const poll = db.polls.find((p) => p._id === votePollMatch[1])
    if (!poll) return fail(config, 404, "Poll not found")
    if (poll.expiresAt && new Date(poll.expiresAt).getTime() < Date.now()) {
      return fail(config, 400, "Poll has expired")
    }
    const idx = Number(body.optionIndex)
    const option = poll.options[idx]
    if (!option) return fail(config, 400, "Invalid option")
    if (option.votes.includes(currentUser._id)) {
      return fail(config, 400, "You have already voted on this option")
    }
    if (!poll.allowMultipleVotes && poll.options.some((o) => o.votes.includes(currentUser._id))) {
      return fail(config, 400, "You have already voted on this poll")
    }
    option.votes.push(currentUser._id)
    poll.totalVotes += 1
    return ok(config, poll, "Vote recorded (preview)")
  }
  const deletePollMatch = path.match(/^\/polls\/delete\/([^/]+)$/)
  if (method === "DELETE" && deletePollMatch) {
    const idx = db.polls.findIndex((p) => p._id === deletePollMatch[1])
    if (idx >= 0) db.polls.splice(idx, 1)
    return ok(config, {}, "Poll deleted (preview)")
  }

  // ---------- SEARCH ----------
  if (method === "GET" && path === "/search") {
    const q = (query.get("q") || "").trim().toLowerCase()
    const type = query.get("type") || "posts"
    const page = Number(query.get("page")) || 1
    const limit = Number(query.get("limit")) || 20
    if (!q) return fail(config, 400, "Search query is required")

    let results: Array<Record<string, unknown>> = []
    if (type === "users") {
      results = db.users
        .filter((u) => u.neighborhood === currentUser.neighborhood && u.name.toLowerCase().includes(q))
        .map((u) => ({ ...toUserSummary(u), type: "user" }))
    } else if (type === "posts") {
      results = db.posts
        .filter((p) => (p.content || "").toLowerCase().includes(q))
        .map((p) => ({ ...p, type: "post" }))
    } else if (type === "events") {
      results = db.events
        .filter((e) => e.title.toLowerCase().includes(q))
        .map((e) => ({ ...e, type: "event" }))
    } else if (type === "polls") {
      results = db.polls
        .filter((p) => p.question.toLowerCase().includes(q))
        .map((p) => ({ ...p, type: "poll" }))
    }
    const { slice, pagination } = paginate(results, page, limit)
    return ok(config, { results: slice, pagination })
  }

  // ---------- ADMIN ----------
  if (path.startsWith("/admin")) {
    if (currentUser.role !== "admin") {
      return fail(config, 403, "Access denied. Admin privileges required.")
    }

    if (method === "GET" && path === "/admin/dashboard") {
      let totalLikes = 0
      db.likes.forEach((set) => {
        totalLikes += set.size
      })
      const neighborhoodCounts = new Map<string, { count: number; city?: string }>()
      db.users.forEach((u) => {
        const entry = neighborhoodCounts.get(u.neighborhood) ?? { count: 0, city: u.city }
        entry.count += 1
        neighborhoodCounts.set(u.neighborhood, entry)
      })
      const topNeighborhoods = [...neighborhoodCounts.entries()]
        .map(([name, info]) => ({ _id: name, count: info.count, city: info.city }))
        .sort((a, b) => b.count - a.count)

      return ok(config, {
        stats: {
          totalUsers: db.users.length,
          activeUsers: db.users.filter((u) => u.status === "active").length,
          bannedUsers: db.users.filter((u) => u.status === "banned").length,
          verifiedUsers: db.users.filter((u) => u.isEmailVerified).length,
          totalPosts: db.posts.length,
          totalEvents: db.events.length,
          totalPolls: db.polls.length,
          totalComments: db.comments.length,
          totalLikes,
        },
        topNeighborhoods,
        recentUsers: db.users.slice(0, 5),
        recentPosts: db.posts.slice(0, 5),
        recentEvents: db.events.slice(0, 5),
      })
    }

    if (method === "GET" && path === "/admin/users") {
      const search = (query.get("search") || "").trim().toLowerCase()
      const roleFilter = query.get("role")
      const statusFilter = query.get("status")
      const nbFilter = (query.get("neighborhood") || "").trim().toLowerCase()

      const filtered = db.users.filter((u) => {
        if (search && !`${u.name} ${u.email} ${u.city} ${u.neighborhood}`.toLowerCase().includes(search)) {
          return false
        }
        if (roleFilter && roleFilter !== "all" && u.role !== roleFilter) return false
        if (statusFilter && statusFilter !== "all" && u.status !== statusFilter) return false
        if (nbFilter && u.neighborhood.toLowerCase() !== nbFilter) return false
        return true
      })
      const { slice, pagination } = paginate(filtered, Number(query.get("page")), Number(query.get("limit")))
      return ok(config, { users: slice, pagination })
    }

    const adminUserRoleMatch = path.match(/^\/admin\/users\/([^/]+)\/role$/)
    if (method === "PATCH" && adminUserRoleMatch) {
      const target = db.users.find((u) => u._id === adminUserRoleMatch[1])
      if (!target) return fail(config, 404, "User not found")
      target.role = body.role as UserRole
      return ok(config, { user: { ...target } })
    }
    const adminUserStatusMatch = path.match(/^\/admin\/users\/([^/]+)\/status$/)
    if (method === "PATCH" && adminUserStatusMatch) {
      const target = db.users.find((u) => u._id === adminUserStatusMatch[1])
      if (!target) return fail(config, 404, "User not found")
      target.status = body.status as UserStatus
      target.bannedReason =
        target.status === "active"
          ? null
          : typeof body.reason === "string" && body.reason.trim()
            ? body.reason.trim()
            : "Violated community guidelines"
      return ok(config, { user: { ...target } })
    }
    const adminVerifyMatch = path.match(/^\/admin\/users\/([^/]+)\/verify-email$/)
    if (method === "PATCH" && adminVerifyMatch) {
      const target = db.users.find((u) => u._id === adminVerifyMatch[1])
      if (!target) return fail(config, 404, "User not found")
      target.isEmailVerified = true
      return ok(config, { user: { ...target } })
    }
    const adminUserDetailMatch = path.match(/^\/admin\/users\/([^/]+)$/)
    if (method === "GET" && adminUserDetailMatch) {
      const target = db.users.find((u) => u._id === adminUserDetailMatch[1])
      if (!target) return fail(config, 404, "User not found")
      return ok(config, {
        user: { ...target },
        counts: {
          posts: db.posts.filter((p) => p.author._id === target._id).length,
          events: db.events.filter((e) => e.author._id === target._id).length,
          polls: db.polls.filter((p) => p.author._id === target._id).length,
          comments: db.comments.filter((c) => c.author._id === target._id).length,
        },
      })
    }
    if (method === "DELETE" && adminUserDetailMatch) {
      const idx = db.users.findIndex((u) => u._id === adminUserDetailMatch[1])
      if (idx >= 0) db.users.splice(idx, 1)
      return ok(config, { message: "User deleted (preview)" })
    }

    if (method === "GET" && path === "/admin/posts") {
      const search = (query.get("search") || "").trim().toLowerCase()
      const filtered = search
        ? db.posts.filter((p) => (p.content || "").toLowerCase().includes(search))
        : db.posts
      const { slice, pagination } = paginate(filtered, Number(query.get("page")), Number(query.get("limit")))
      return ok(config, { posts: slice, pagination })
    }
    const adminDelPost = path.match(/^\/admin\/posts\/([^/]+)$/)
    if (method === "DELETE" && adminDelPost) {
      const idx = db.posts.findIndex((p) => p._id === adminDelPost[1])
      if (idx >= 0) db.posts.splice(idx, 1)
      return ok(config, { message: "Post removed (preview)" })
    }

    if (method === "GET" && path === "/admin/events") {
      const search = (query.get("search") || "").trim().toLowerCase()
      const category = query.get("category")
      const filtered = db.events.filter((e) => {
        if (search && !`${e.title} ${e.venue} ${e.organizer || ""}`.toLowerCase().includes(search)) {
          return false
        }
        if (category && category !== "all" && e.category !== category) return false
        return true
      })
      const { slice, pagination } = paginate(filtered, Number(query.get("page")), Number(query.get("limit")))
      return ok(config, { events: slice, pagination })
    }
    const adminDelEvent = path.match(/^\/admin\/events\/([^/]+)$/)
    if (method === "DELETE" && adminDelEvent) {
      const idx = db.events.findIndex((e) => e._id === adminDelEvent[1])
      if (idx >= 0) db.events.splice(idx, 1)
      return ok(config, { message: "Event removed (preview)" })
    }

    if (method === "GET" && path === "/admin/polls") {
      const search = (query.get("search") || "").trim().toLowerCase()
      const filtered = search
        ? db.polls.filter((p) => p.question.toLowerCase().includes(search))
        : db.polls
      const { slice, pagination } = paginate(filtered, Number(query.get("page")), Number(query.get("limit")))
      return ok(config, { polls: slice, pagination })
    }
    const adminEndPoll = path.match(/^\/admin\/polls\/([^/]+)\/end$/)
    if (method === "PATCH" && adminEndPoll) {
      const poll = db.polls.find((p) => p._id === adminEndPoll[1])
      if (!poll) return fail(config, 404, "Poll not found")
      poll.expiresAt = new Date().toISOString()
      return ok(config, { poll })
    }
    const adminDelPoll = path.match(/^\/admin\/polls\/([^/]+)$/)
    if (method === "DELETE" && adminDelPoll) {
      const idx = db.polls.findIndex((p) => p._id === adminDelPoll[1])
      if (idx >= 0) db.polls.splice(idx, 1)
      return ok(config, { message: "Poll removed (preview)" })
    }

    if (method === "GET" && path === "/admin/comments") {
      const search = (query.get("search") || "").trim().toLowerCase()
      const enriched = db.comments
        .filter((c) => !search || c.content.toLowerCase().includes(search))
        .map((c) => {
          const parentId = typeof c.post === "string" ? c.post : c.post?._id
          const post = db.posts.find((p) => p._id === parentId)
          const evt = db.events.find((e) => e._id === parentId)
          const poll = db.polls.find((p) => p._id === parentId)
          return {
            ...c,
            post: post
              ? { _id: post._id, content: post.content }
              : evt
                ? { _id: evt._id, title: evt.title }
                : poll
                  ? { _id: poll._id, question: poll.question }
                  : null,
          }
        })
      const { slice, pagination } = paginate(enriched, Number(query.get("page")), Number(query.get("limit")))
      return ok(config, { comments: slice, pagination })
    }
    const adminDelComment = path.match(/^\/admin\/comments\/([^/]+)$/)
    if (method === "DELETE" && adminDelComment) {
      const idx = db.comments.findIndex((c) => c._id === adminDelComment[1])
      if (idx >= 0) db.comments.splice(idx, 1)
      return ok(config, { message: "Comment removed (preview)" })
    }
  }

  return fail(config, 404, `No preview handler for ${method} ${path}`)
}
