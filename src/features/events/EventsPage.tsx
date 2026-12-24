import { useState } from "react"
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { CalendarDays, Plus } from "lucide-react"
import { eventsApi } from "@/lib/api/events.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { EventCard } from "./EventCard"
import { Button } from "@/components/ui/Button"
import { EventSkeleton } from "@/components/ui/Skeleton"
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { cn } from "@/lib/utils/format"
import { EVENT_CATEGORIES, type EventCategory } from "@/types/api"

const PAGE_SIZE = 12

export function EventsPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<"neighborhood" | "mine">("neighborhood")
  const [category, setCategory] = useState<EventCategory | "All">("All")
  const [page, setPage] = useState(1)

  const eventsQuery = useQuery({
    queryKey: [
      ...(tab === "neighborhood" ? queryKeys.events.feed : queryKeys.events.myEvents),
      page,
    ],
    queryFn: ({ signal }) =>
      tab === "neighborhood"
        ? eventsApi.getFeed(page, PAGE_SIZE, signal)
        : eventsApi.getMyEvents(page, PAGE_SIZE, signal),
  })

  const rawEvents = eventsQuery.data?.events ?? []
  const filteredEvents =
    category === "All"
      ? rawEvents
      : rawEvents.filter((event) => event.category === category)
  const total = eventsQuery.data?.pagination?.total ?? rawEvents.length

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
            Community Events
          </h1>
          <p className="text-sm text-ink-muted">
            Gatherings organized by neighbors in {user?.neighborhood || "your area"}.
          </p>
        </div>

        <Link to="/app/events/new">
          <Button>
            <Plus className="h-4 w-4" />
            Host event
          </Button>
        </Link>
      </header>

      {/* Tabs + Category filter chips */}
      <div className="flex flex-col gap-3 border-b border-border pb-4">
        <div className="inline-flex w-fit rounded-lg border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => {
              setTab("neighborhood")
              setPage(1)
            }}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
              tab === "neighborhood"
                ? "bg-forest text-ivory"
                : "text-ink-muted hover:text-ink"
            )}
          >
            Neighborhood events
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("mine")
              setPage(1)
            }}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
              tab === "mine"
                ? "bg-forest text-ivory"
                : "text-ink-muted hover:text-ink"
            )}
          >
            My events
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", ...EVENT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                category === cat
                  ? "border-forest bg-forest-soft text-forest"
                  : "border-border bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {eventsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <EventSkeleton />
          <EventSkeleton />
          <EventSkeleton />
        </div>
      ) : eventsQuery.isError ? (
        <ErrorState
          message={
            eventsQuery.error instanceof Error
              ? eventsQuery.error.message
              : "Could not load events."
          }
          onRetry={() => eventsQuery.refetch()}
        />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title={
            category !== "All"
              ? `No ${category.toLowerCase()} events on this page`
              : tab === "mine"
                ? "You haven't hosted any events yet"
                : "No neighborhood events yet"
          }
          description={
            category !== "All"
              ? "Try switching back to All categories or checking another page."
              : "Bring neighbors together with a local meetup, sports game, workshop, festival, or charity drive."
          }
          action={
            category !== "All" ? (
              <Button variant="outline" size="sm" onClick={() => setCategory("All")}>
                Show all categories
              </Button>
            ) : (
              <Link to="/app/events/new">
                <Button size="sm">Create first event</Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
          <PaginationBar
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(next) => {
              setPage(next)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            isLoading={eventsQuery.isFetching}
          />
        </>
      )}
    </div>
  )
}
