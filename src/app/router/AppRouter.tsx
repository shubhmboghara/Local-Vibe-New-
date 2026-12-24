import { lazy, Suspense, useEffect } from "react"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { AdminRoute, GuestRoute, ProtectedRoute } from "./RouteGuards"
import { CommunityLayout } from "@/app/layouts/CommunityLayout"
import { AdminLayout } from "@/app/layouts/AdminLayout"

import { WelcomePage } from "@/features/auth/WelcomePage"
import { LoginPage } from "@/features/auth/LoginPage"
import { RegisterPage } from "@/features/auth/RegisterPage"
import { VerifyOtpPage } from "@/features/auth/VerifyOtpPage"
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage"

import { FeedPage } from "@/features/feed/FeedPage"
import { ExplorePage } from "@/features/search/ExplorePage"
import { EventsPage } from "@/features/events/EventsPage"
import { EventDetailPage } from "@/features/events/EventDetailPage"
import { EventFormPage } from "@/features/events/EventFormPage"
import { PollsPage } from "@/features/polls/PollsPage"
import { SavedPage } from "@/features/bookmarks/SavedPage"
import { ProfilePage } from "@/features/profile/ProfilePage"
import { SettingsPage } from "@/features/settings/SettingsPage"

import { NotFoundPage } from "@/components/shared/NotFoundPage"
import { Skeleton } from "@/components/ui/Skeleton"

const AdminDashboardPage = lazy(() =>
  import("@/features/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  }))
)
const AdminUsersPage = lazy(() =>
  import("@/features/admin/AdminUsersPage").then((m) => ({
    default: m.AdminUsersPage,
  }))
)
const AdminPostsPage = lazy(() =>
  import("@/features/admin/AdminPostsPage").then((m) => ({
    default: m.AdminPostsPage,
  }))
)
const AdminEventsPage = lazy(() =>
  import("@/features/admin/AdminEventsPage").then((m) => ({
    default: m.AdminEventsPage,
  }))
)
const AdminPollsPage = lazy(() =>
  import("@/features/admin/AdminPollsPage").then((m) => ({
    default: m.AdminPollsPage,
  }))
)
const AdminCommentsPage = lazy(() =>
  import("@/features/admin/AdminCommentsPage").then((m) => ({
    default: m.AdminCommentsPage,
  }))
)

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
  }, [pathname])
  return null
}

function AdminFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Public landing */}
        <Route path="/" element={<WelcomePage />} />

        {/* Guest-only auth routes */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Accessible regardless of session state */}
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Authenticated community experience */}
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<CommunityLayout />}>
            <Route index element={<Navigate to="/app/feed" replace />} />
            <Route path="feed" element={<FeedPage />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="events/new" element={<EventFormPage />} />
            <Route path="events/:eventId" element={<EventDetailPage />} />
            <Route path="events/:eventId/edit" element={<EventFormPage />} />
            <Route path="polls" element={<PollsPage />} />
            <Route path="saved" element={<SavedPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="profile/:userId" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Authorized administrator experience (lazy-loaded chunk) */}
        <Route element={<AdminRoute />}>
          <Route
            path="/admin"
            element={
              <Suspense fallback={<AdminFallback />}>
                <AdminLayout />
              </Suspense>
            }
          >
            <Route
              index
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="users"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminUsersPage />
                </Suspense>
              }
            />
            <Route
              path="posts"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminPostsPage />
                </Suspense>
              }
            />
            <Route
              path="events"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminEventsPage />
                </Suspense>
              }
            />
            <Route
              path="polls"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminPollsPage />
                </Suspense>
              }
            />
            <Route
              path="comments"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminCommentsPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
