import landingNeighborhood from "@/assets/landing-neighborhood.jpg"
import authCourtyard from "@/assets/auth-courtyard.jpg"
import communityGathering from "@/assets/community-gathering.jpg"
import { DEMO_ADMIN_EMAIL, DEMO_USER_EMAIL, type DemoRole } from "./demoState"
import type {
  CommentItem,
  CommunityEvent,
  Poll,
  Post,
  User,
} from "@/types/api"

const now = Date.now()
const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString()
const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString()
const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString()
const daysAhead = (d: number) => new Date(now + d * 24 * 60 * 60 * 1000).toISOString()

export interface DemoDatabase {
  users: User[]
  posts: Post[]
  events: CommunityEvent[]
  polls: Poll[]
  comments: CommentItem[]
  likes: Map<string, Set<string>>
  bookmarks: Map<string, Set<string>>
  follows: Set<string> // `${followerId}:${followingId}`
}

function createInitialDb(): DemoDatabase {
  const users: User[] = [
    {
      _id: "demo-user-1",
      name: "Aarav Patel",
      email: DEMO_USER_EMAIL,
      phoneNumber: "9825012345",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Vesu",
      banner: authCourtyard,
      bio: "Architect and weekend cyclist. Sharing Vesu street updates and morning run routes.",
      role: "user",
      status: "active",
      isEmailVerified: true,
      createdAt: daysAgo(92),
    },
    {
      _id: "demo-admin-1",
      name: "Meera Deshmukh",
      email: DEMO_ADMIN_EMAIL,
      phoneNumber: "9898076543",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Vesu",
      banner: landingNeighborhood,
      bio: "Neighborhood moderator helping keep Vesu updates helpful, respectful, and local.",
      role: "admin",
      status: "active",
      isEmailVerified: true,
      createdAt: daysAgo(180),
    },
    {
      _id: "demo-user-2",
      name: "Priya Mehta",
      email: "priya.mehta@example.invalid",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Vesu",
      bio: "Home baker, terrace gardener, and organizer for the Sunday courtyard swap.",
      role: "user",
      status: "active",
      isEmailVerified: true,
      createdAt: daysAgo(64),
    },
    {
      _id: "demo-user-3",
      name: "Rohan Desai",
      email: "rohan.desai@example.invalid",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Vesu",
      bio: "Badminton regular near Canal Road. Always happy to welcome new neighbors.",
      role: "user",
      status: "active",
      isEmailVerified: true,
      createdAt: daysAgo(45),
    },
    {
      _id: "demo-user-4",
      name: "Ananya Joshi",
      email: "ananya.joshi@example.invalid",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Vesu",
      bio: "Teacher and book-club host at Green Park Courtyard.",
      role: "user",
      status: "active",
      isEmailVerified: false,
      createdAt: daysAgo(12),
    },
    {
      _id: "demo-user-5",
      name: "Devansh Shah",
      email: "devansh.shah@example.invalid",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Adajan",
      bio: "Graphic designer and photography enthusiast across the river.",
      role: "user",
      status: "suspended",
      bannedReason: "Repeated off-topic promotional posts (sample moderation note)",
      isEmailVerified: true,
      createdAt: daysAgo(30),
    },
    {
      _id: "demo-user-6",
      name: "Kavita Nair",
      email: "kavita.nair@example.invalid",
      state: "Gujarat",
      city: "Surat",
      neighborhood: "Vesu",
      bio: "Pediatric nurse and volunteer lead for the weekend tree drive.",
      role: "user",
      status: "active",
      isEmailVerified: true,
      createdAt: daysAgo(105),
    },
  ]

  const summary = (u: User) => ({
    _id: u._id,
    name: u.name,
    avatar: u.avatar,
    banner: u.banner,
    neighborhood: u.neighborhood,
    city: u.city,
    state: u.state,
    email: u.email,
    role: u.role,
    status: u.status,
  })

  const posts: Post[] = [
    {
      _id: "demo-post-1",
      author: summary(users[2]),
      content:
        "Morning light along the lane outside Green Park looked peaceful today. The little book exchange box near Gate 2 just got restocked with novels and kids' stories — feel free to swap one on your walk.",
      media: [landingNeighborhood],
      createdAt: minsAgo(48),
    },
    {
      _id: "demo-post-2",
      author: summary(users[3]),
      content:
        "Heads up for morning runners and cyclists: the street repair near the Canal Road bakery corner is wrapped up, and the lane is smooth again. Water station is open from 6:30 AM.",
      media: [],
      createdAt: hoursAgo(4),
    },
    {
      _id: "demo-post-3",
      author: summary(users[6]), // Kavita
      content:
        "Our potted herbs and handmade ceramics swap table is taking shape for this weekend's courtyard gathering. Bring a spare cutting, a pot, or just drop by for chai with neighbors.",
      media: [communityGathering, authCourtyard],
      createdAt: hoursAgo(11),
    },
    {
      _id: "demo-post-4",
      author: summary(users[0]),
      content:
        "Anyone else notice how cool the breeze gets after 6 PM around the south walkway? Thinking we should keep the benches shaded with two more bougainvillea planters.",
      media: [authCourtyard],
      createdAt: daysAgo(1),
    },
    {
      _id: "demo-post-5",
      author: summary(users[1]),
      content:
        "Reminder: Waste segregation pickups shift to 7:15 AM starting Monday for Blocks A through D. Dry recyclables go in the blue bin.",
      media: [],
      createdAt: daysAgo(2),
    },
  ]

  const events: CommunityEvent[] = [
    {
      _id: "demo-event-1",
      author: summary(users[2]),
      title: "Sunday Courtyard Market & Plant Swap",
      description:
        "A relaxed morning market hosted by Vesu neighbors featuring potted herbs, terracotta planters, homemade sourdough, and a free seedling exchange table. Bring reusable bags and a spare cutting if you have one.",
      date: daysAhead(3),
      startTime: "08:30",
      endTime: "12:00",
      venue: "Green Park Courtyard",
      location: "Behind Gate 2, Vesu",
      maxParticipants: 80,
      registrationLink: "https://example.com/vesu-courtyard-market",
      banner: communityGathering,
      organizer: "Vesu Garden Collective",
      category: "Community",
      createdAt: daysAgo(3),
    },
    {
      _id: "demo-event-2",
      author: summary(users[3]),
      title: "Weekend Doubles Badminton Meetup",
      description:
        "Friendly rotational doubles games open to beginners and intermediate players. Extra racquets are available for anyone stopping by for the first time.",
      date: daysAhead(6),
      startTime: "07:00",
      endTime: "09:00",
      venue: "Canal Road Community Court",
      location: "Court 1 & 2, Vesu",
      maxParticipants: 16,
      registrationLink: null,
      banner: null,
      organizer: "Rohan Desai",
      category: "Sports",
      createdAt: daysAgo(5),
    },
    {
      _id: "demo-event-3",
      author: summary(users[4]),
      title: "Neighborhood Book Circle: Autumn Stories",
      description:
        "An informal reading afternoon under the courtyard trees. No mandatory book this month — bring one short story or novel you loved recently and tell the circle why.",
      date: daysAhead(10),
      startTime: "17:00",
      endTime: "18:30",
      venue: "Shaded Bench Terrace",
      location: "Block C Garden, Vesu",
      maxParticipants: 25,
      registrationLink: null,
      banner: authCourtyard,
      organizer: "Ananya Joshi",
      category: "Education",
      createdAt: daysAgo(4),
    },
    {
      _id: "demo-event-4",
      author: summary(users[6]),
      title: "Winter Warmth Clothing Drive",
      description:
        "Drop off gently used jackets, sweaters, blankets, and children's shoes. Volunteers will sort and pack items together for local shelters before evening.",
      date: daysAhead(14),
      startTime: "10:00",
      endTime: "14:00",
      venue: "Clubhouse Veranda",
      location: "Near Main Fountain, Vesu",
      maxParticipants: 0,
      registrationLink: null,
      banner: landingNeighborhood,
      organizer: "Vesu Care Volunteers",
      category: "Charity",
      createdAt: daysAgo(2),
    },
  ]

  const polls: Poll[] = [
    {
      _id: "demo-poll-1",
      author: summary(users[1]),
      question: "Which evening works best for the monthly lane cleanup and tea catch-up?",
      options: [
        { _id: "opt-1a", text: "Saturday 5:30 PM", votes: ["demo-user-2", "demo-user-3", "demo-user-6"] },
        { _id: "opt-1b", text: "Sunday 8:00 AM", votes: ["demo-user-4", "demo-admin-1"] },
        { _id: "opt-1c", text: "Wednesday 6:30 PM", votes: ["demo-user-1"] },
      ],
      duration: "7 Days",
      allowMultipleVotes: false,
      expiresAt: daysAhead(5),
      totalVotes: 6,
      createdAt: daysAgo(2),
    },
    {
      _id: "demo-poll-2",
      author: summary(users[2]),
      question: "Which additions would you like in the shared courtyard garden? (Pick any)",
      options: [
        { _id: "opt-2a", text: "Herb planter boxes (basil, mint, curry leaf)", votes: ["demo-user-2", "demo-user-6", "demo-admin-1"] },
        { _id: "opt-2b", text: "Two extra wooden benches", votes: ["demo-user-3", "demo-user-4"] },
        { _id: "opt-2c", text: "Solar pathway lanterns", votes: ["demo-user-2", "demo-user-3", "demo-user-4", "demo-user-6"] },
      ],
      duration: "30 Days",
      allowMultipleVotes: true,
      expiresAt: daysAhead(18),
      totalVotes: 9,
      createdAt: daysAgo(4),
    },
    {
      _id: "demo-poll-3",
      author: summary(users[3]),
      question: "Should we reserve Court 2 on Sundays exclusively for kids & beginners?",
      options: [
        { _id: "opt-3a", text: "Yes, 8–10 AM only", votes: ["demo-user-2", "demo-user-4", "demo-user-6", "demo-user-1"] },
        { _id: "opt-3b", text: "No, keep open rotation", votes: ["demo-user-3"] },
      ],
      duration: "3 Days",
      allowMultipleVotes: false,
      expiresAt: daysAgo(1),
      totalVotes: 5,
      createdAt: daysAgo(4),
    },
  ]

  const comments: CommentItem[] = [
    {
      _id: "demo-comment-1",
      post: "demo-post-1",
      onModel: "Post",
      author: summary(users[0]),
      content: "Dropped off two mysteries yesterday — love that the book box is thriving!",
      createdAt: minsAgo(25),
    },
    {
      _id: "demo-comment-2",
      post: "demo-post-1",
      onModel: "Post",
      author: summary(users[6]),
      content: "Will swing by after my morning shift with a couple of kids' books.",
      createdAt: minsAgo(14),
    },
    {
      _id: "demo-comment-3",
      post: "demo-post-3",
      onModel: "Post",
      author: summary(users[3]),
      content: "Count me in! I'll bring extra mint cuttings from the balcony.",
      createdAt: hoursAgo(6),
    },
    {
      _id: "demo-comment-4",
      post: "demo-event-1",
      onModel: "Event",
      author: summary(users[4]),
      content: "Is there a table for homemade jams or only plants and pottery?",
      createdAt: daysAgo(1),
    },
  ]

  const likes = new Map<string, Set<string>>([
    ["demo-post-1", new Set(["demo-user-1", "demo-user-2", "demo-user-3", "demo-user-6"])],
    ["demo-post-2", new Set(["demo-user-2", "demo-admin-1"])],
    ["demo-post-3", new Set(["demo-user-1", "demo-user-3", "demo-user-4", "demo-admin-1"])],
    ["demo-post-4", new Set(["demo-user-2", "demo-user-6"])],
    ["demo-event-1", new Set(["demo-user-1", "demo-user-3", "demo-user-6"])],
  ])

  const bookmarks = new Map<string, Set<string>>([
    ["demo-user-1", new Set(["demo-post-1", "demo-event-1"])],
    ["demo-admin-1", new Set(["demo-post-3", "demo-poll-2"])],
  ])

  const follows = new Set<string>([
    "demo-user-1:demo-user-2",
    "demo-user-1:demo-user-3",
    "demo-user-1:demo-user-6",
    "demo-user-2:demo-user-1",
    "demo-user-3:demo-user-1",
    "demo-user-6:demo-user-1",
    "demo-admin-1:demo-user-2",
  ])

  return { users, posts, events, polls, comments, likes, bookmarks, follows }
}

let db: DemoDatabase = createInitialDb()

export function getDemoDb(): DemoDatabase {
  return db
}

export function resetDemoDb(): void {
  db = createInitialDb()
}

export function getActiveDemoUser(role: DemoRole): User {
  const id = role === "admin" ? "demo-admin-1" : "demo-user-1"
  return db.users.find((u) => u._id === id) ?? db.users[0]
}

export function toUserSummary(u: User) {
  return {
    _id: u._id,
    name: u.name,
    avatar: u.avatar,
    banner: u.banner,
    neighborhood: u.neighborhood,
    city: u.city,
    state: u.state,
    bio: u.bio || undefined,
    email: u.email,
    role: u.role,
    status: u.status,
  }
}

export function makeDemoId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}
