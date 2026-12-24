import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  MessageSquareText,
  Vote,
} from "lucide-react"
import { postsApi } from "@/lib/api/posts.api"
import { eventsApi } from "@/lib/api/events.api"
import { pollsApi } from "@/lib/api/polls.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { PostComposer } from "@/features/posts/PostComposer"
import { PostCard } from "@/features/posts/PostCard"
import { PostSkeleton, Skeleton } from "@/components/ui/Skeleton"
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { formatEventDateParts, getTimeRemaining } from "@/lib/utils/format"

const PAGE_SIZE = 20

export function FeedPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const autoFocusComposer = searchParams.get("compose") === "1"

  const feedQuery = useQuery({
    queryKey: [...queryKeys.posts.feed, page],
    queryFn: ({ signal }) => postsApi.getFeed(page, PAGE_SIZE, signal),
  })

  const upcomingEventsQuery = useQuery({
    queryKey: [...queryKeys.events.feed, "sidebar"],
    queryFn: ({ signal }) => eventsApi.getFeed(1, 3, signal),
    staleTime: 60 * 1000,
  })

  const activePollsQuery = useQuery({
    queryKey: [...queryKeys.polls.feed, "sidebar"],
    queryFn: ({ signal }) => pollsApi.getFeed(1, 3, signal),
    staleTime: 60 * 1000,
  })

  const posts = feedQuery.data?.posts ?? []
  const totalPosts = feedQuery.data?.totalposts ?? 0
  const events = upcomingEventsQuery.data?.events ?? []
  const polls = activePollsQuery.data?.polls ?? []

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
      {/* Main Feed Column */}
      <div className="xl:col-span-8 space-y-5 min-w-0">
        {/* Neighborhood header */}
        <header className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-terracotta">
            <MapPin className="h-3.5 w-3.5" />
            <span>
              {[user?.neighborhood, user?.city, user?.state].filter(Boolean).join(" · ") ||
                "Your neighborhood"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
            Neighborhood Feed
          </h1>
          <p className="text-sm text-ink-muted">
            Updates shared directly by neighbors in {user?.neighborhood || "your area"}.
          </p>
        </header>

        {/* Composer */}
        <PostComposer
          autoFocus={autoFocusComposer}
          onCreated={() => {
            if (page !== 1) setPage(1)
          }}
        />

        {/* Feed list */}
        {feedQuery.isLoading ? (
          <div className="space-y-4">
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </div>
        ) : feedQuery.isError ? (
          <ErrorState
            message={
              feedQuery.error instanceof Error
                ? feedQuery.error.message
                : "Unable to load neighborhood posts."
            }
            onRetry={() => feedQuery.refetch()}
          />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={<MessageSquareText className="h-5 w-5" />}
            title="No posts in your neighborhood yet"
            description={`Be the first person in ${user?.neighborhood || "your neighborhood"} to share an update, photo, or local question above.`}
          />
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
            <PaginationBar
              page={page}
              limit={PAGE_SIZE}
              total={totalPosts}
              onPageChange={(next) => {
                setPage(next)
                window.scrollTo({ top: 0, behavior: "smooth" })
              }}
              isLoading={feedQuery.isFetching}
            />
          </div>
        )}
      </div>

      {/* Contextual Right Panel — strictly API-backed */}
      <aside className="hidden xl:block xl:col-span-4 space-y-5 sticky top-7">
        {/* Upcoming events */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-terracotta" />
              Upcoming Events
            </h2>
            <Link
              to="/app/events"
              className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-0.5"
            >
              See all
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {upcomingEventsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : upcomingEventsQuery.isError ? (
            <p className="text-xs text-ink-subtle">Events unavailable right now.</p>
          ) : events.length === 0 ? (
            <p className="text-xs text-ink-subtle leading-relaxed">
              No neighborhood events scheduled yet.{" "}
              <Link to="/app/events/new" className="font-semibold text-forest hover:underline">
                Host one
              </Link>
              .
            </p>
          ) : (
            <div className="space-y-3">
              {events.map((event) => {
                const dateParts = formatEventDateParts(event.date)
                return (
                  <Link
                    key={event._id}
                    to={`/app/events/${event._id}`}
                    className="flex items-start gap-3 rounded-lg p-2 -mx-2 hover:bg-surface-subtle transition-colors"
                  >
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-terracotta-soft text-[#9B502B]">
                      <span className="text-[10px] font-bold leading-none">{dateParts.month}</span>
                      <span className="text-sm font-extrabold leading-tight tabular-nums">
                        {dateParts.day}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">{event.title}</p>
                      <p className="text-xs text-ink-subtle truncate mt-0.5">
                        {event.venue} · {event.startTime}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* Active polls */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <Vote className="h-4 w-4 text-forest" />
              Neighborhood Polls
            </h2>
            <Link
              to="/app/polls"
              className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-0.5"
            >
              See all
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {activePollsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : activePollsQuery.isError ? (
            <p className="text-xs text-ink-subtle">Polls unavailable right now.</p>
          ) : polls.length === 0 ? (
            <p className="text-xs text-ink-subtle leading-relaxed">
              No active polls yet.{" "}
              <Link to="/app/polls?create=1" className="font-semibold text-forest hover:underline">
                Start a vote
              </Link>
              .
            </p>
          ) : (
            <div className="space-y-3">
              {polls.map((poll) => {
                const status = getTimeRemaining(poll.expiresAt)
                return (
                  <Link
                    key={poll._id}
                    to="/app/polls"
                    className="block rounded-lg border border-border/80 bg-ivory/60 p-3 hover:border-forest/35 transition-colors"
                  >
                    <p className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
                      {poll.question}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-ink-subtle tabular-nums">
                      {poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"} · {status.label}
                    </p>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* Honest neighborhood scope note */}
        <section className="rounded-xl border border-border/80 bg-surface-subtle/70 p-4 text-xs text-ink-muted leading-relaxed">
          <p className="font-semibold text-ink">Neighborhood-only space</p>
          <p className="mt-1">
            Feeds, events, polls, and search show content created by residents in{" "}
            <span className="font-semibold text-forest">{user?.neighborhood}</span>.
          </p>
        </section>
      </aside>
    </div>
  )
}
