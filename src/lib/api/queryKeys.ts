export const queryKeys = {
  auth: {
    currentUser: ["auth", "current-user"] as const,
  },
  users: {
    profile: (userId: string) => ["users", "profile", userId] as const,
    myProfile: ["users", "profile", "me"] as const,
    phone: ["users", "phone"] as const,
    followCounts: (userId: string) => ["follow", "counts", userId] as const,
    followers: (userId: string) => ["follow", "followers", userId] as const,
    following: (userId: string) => ["follow", "following", userId] as const,
    myFollowingSet: (userId: string) => ["follow", "my-following-set", userId] as const,
  },
  posts: {
    feed: ["posts", "feed"] as const,
    myPosts: ["posts", "my-posts"] as const,
    userPosts: (userId: string) => ["posts", "user", userId] as const,
  },
  social: {
    likeCount: (itemId: string) => ["social", "like", "count", itemId] as const,
    likeStatus: (itemId: string) => ["social", "like", "status", itemId] as const,
    comments: (itemId: string) => ["social", "comments", itemId] as const,
  },
  bookmarks: {
    ids: ["bookmarks", "ids"] as const,
    feed: ["bookmarks", "feed"] as const,
  },
  events: {
    feed: ["events", "feed"] as const,
    myEvents: ["events", "my-events"] as const,
    userEvents: (userId: string) => ["events", "user", userId] as const,
    detail: (eventId: string) => ["events", "detail", eventId] as const,
  },
  polls: {
    feed: ["polls", "feed"] as const,
    myPolls: ["polls", "my-polls"] as const,
    userPolls: (userId: string) => ["polls", "user", userId] as const,
    detail: (pollId: string) => ["polls", "detail", pollId] as const,
    results: (pollId: string) => ["polls", "results", pollId] as const,
  },
  search: (type: string, q: string) => ["search", type, q] as const,
  admin: {
    dashboard: ["admin", "dashboard"] as const,
    users: (params: object) => ["admin", "users", params] as const,
    userDetail: (userId: string) => ["admin", "user-detail", userId] as const,
    posts: (params: object) => ["admin", "posts", params] as const,
    events: (params: object) => ["admin", "events", params] as const,
    polls: (params: object) => ["admin", "polls", params] as const,
    comments: (params: object) => ["admin", "comments", params] as const,
  },
}
