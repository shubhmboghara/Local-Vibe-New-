# Local-Vibe — Frontend

A ground-up React + TypeScript frontend for **Local-Vibe**, a neighborhood-based social community platform built directly against the existing Express/MongoDB REST API contract in `shubhmboghara/Local-Vibe/tree/main/backend`.

> This frontend was designed and implemented fresh from the backend contract only — no previous frontend code was inspected or reused.

## Stack

- React 19 + TypeScript (`strict: true`)
- Vite
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router
- TanStack Query
- Axios (centralized client with HttpOnly credentials & single-flight refresh)
- React Hook Form + Zod
- Lucide React
- Framer Motion (`MotionConfig reducedMotion="user"`)
- Sonner toast notifications

## Getting Started

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Verify `VITE_API_BASE_URL` matches your running backend server (`backend/server.js` defaults to port `780` when `PORT` is not set in `backend/.env`):
   ```env
   VITE_API_BASE_URL=http://localhost:780/api
   ```
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Application Structure

```text
src/
  app/
    layouts/        # CommunityLayout (editorial consumer) & AdminLayout (operations console)
    providers/      # QueryProvider & AuthProvider (real session restoration)
    router/         # AppRouter & RouteGuards
  components/
    shared/         # BrandLogo, EmptyState, ErrorState, MediaLightbox, PaginationBar, NotFoundPage
    ui/             # Button, FormControls, Badge, Avatar, Modal, ConfirmDialog, DropdownMenu, Skeleton
  features/
    admin/          # Overview, Users, Posts, Events, Polls, Comments moderation console
    auth/           # Welcome, Login, Register, Verify OTP, Forgot Password
    bookmarks/      # Shared bookmark hooks & Saved items page
    comments/       # Polymorphic CommentSection (100-char limit + pagination)
    events/         # EventCard, EventsPage, EventDetailPage, EventFormPage
    feed/           # Flagship neighborhood FeedPage + contextual API-backed sidebar
    polls/          # PollCard, CreatePollModal, PollsPage
    posts/          # PostComposer, EditPostModal, PostCard
    profile/        # ProfilePage (own/other), follow counts, followers/following lists, tabs
    search/         # ExplorePage (debounced neighborhood search with explicit type)
    settings/       # Profile details, avatar/banner, email OTP, phone, password
  hooks/            # useDebounce
  lib/
    api/            # client.ts, queryKeys.ts, auth/users/posts/social/events/polls/search/bookmarks/admin APIs
    utils/          # format.ts (relative time, URL safety, video detection, cn)
  styles/           # index.css design tokens
  types/            # api.ts domain contracts
```

## Notes on Backend Contract & Gaps

### Features intentionally NOT faked (no backend API exists)
- Direct messaging / live chat
- Notifications
- Internal RSVP / event attendance tracking (external `registrationLink` is rendered only when valid)
- Aadhaar verification
- City-wide / global feeds or "suggested neighbors" discovery (all feeds & search are scoped to `user.neighborhood`)
- Changing neighborhood/city/state after registration

### Backend Issues Found During Audit (Unmodified)
- **`src/app.js`**: Missing global Express JSON error-handling middleware (Express 5 falls back to HTML error output). The frontend API client defensively normalizes both JSON and HTML error strings.
- **`src/app.js`**: CORS callback calls `callback(null, true)` in both branches with `credentials: true`.
- **`src/utils/cookieOptions.js`**: Omits `sameSite` and `secure` flags needed for cross-origin HTTPS cookie sessions in production.
- **`src/middleware/auth.middleware.js`**: Checks `user.status === "banned"` but does not block `"suspended"` accounts.
- **`src/services/user.service.js` (`deleteBannerService`)**: Deletes the banner asset from Cloudinary without clearing `user.banner` in MongoDB or returning `user`.
- **`src/services/user.service.js` (`deletePhoneService`)**: Sets `phoneNumber: null` instead of `$unset`, which can trigger unique-index collisions under a sparse index when multiple users remove their phone number.
- **`src/services/post.service.js` (`updatePostService`)**: Checks `if (content)` so clearing `content` to `""` on an image post is ignored.
- **`src/services/search.service.js` & `src/services/admin.service.js`**: Unescaped user search strings are passed directly into MongoDB `$regex`.
- **`src/services/follow.service.js`**: No `GET /api/follow/status/:userId` endpoint; profile pages infer follow state from `GET /api/follow/following/:myUserId?limit=200`.
- **`src/controllers/post.controller.js`**: `GET /api/post/feed` returns `{ posts, totalposts }` rather than a `pagination` object.
