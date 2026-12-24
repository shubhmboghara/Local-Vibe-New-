import { useState } from "react"
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Compass, MapPin, Search, X } from "lucide-react"
import { searchApi } from "@/lib/api/search.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { useDebounce } from "@/hooks/useDebounce"
import { PostCard } from "@/features/posts/PostCard"
import { EventCard } from "@/features/events/EventCard"
import { PollCard } from "@/features/polls/PollCard"
import { Avatar } from "@/components/ui/Avatar"
import { PostSkeleton } from "@/components/ui/Skeleton"
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { cn } from "@/lib/utils/format"
import type { CommunityEvent, Poll, Post, SearchType, UserSummary } from "@/types/api"

const SEARCH_TABS: Array<{ id: SearchType; label: string; placeholder: string }> = [
  { id: "posts", label: "Posts", placeholder: "Search neighborhood posts…" },
  { id: "users", label: "Neighbors", placeholder: "Search neighbors by name…" },
  { id: "events", label: "Events", placeholder: "Search events by title…" },
  { id: "polls", label: "Polls", placeholder: "Search polls by question…" },
]

const PAGE_SIZE = 15

export function ExplorePage() {
  const { user } = useAuth()
  const [rawQuery, setRawQuery] = useState("")
  const [type, setType] = useState<SearchType>("posts")
  const [page, setPage] = useState(1)

  const debouncedQuery = useDebounce(rawQuery.trim(), 320)
  const activeTab = SEARCH_TABS.find((t) => t.id === type) ?? SEARCH_TABS[0]

  const searchQuery = useQuery({
    queryKey: [...queryKeys.search(type, debouncedQuery), page],
    queryFn: ({ signal }) =>
      searchApi.search({ q: debouncedQuery, type, page, limit: PAGE_SIZE }, signal),
    enabled: debouncedQuery.length > 0,
  })

  const results = searchQuery.data?.results ?? []
  const total = searchQuery.data?.pagination?.total ?? results.length

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header className="space-y-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-terracotta">
          <MapPin className="h-3.5 w-3.5" />
          <span>Searching within {user?.neighborhood || "your neighborhood"}</span>
        </div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
          Explore
        </h1>
        <p className="text-sm text-ink-muted">
          Find neighbors, local posts, upcoming events, and polls in your neighborhood.
        </p>
      </header>

      {/* Search bar + category tabs */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
          <input
            type="search"
            value={rawQuery}
            onChange={(e) => {
              setRawQuery(e.target.value)
              setPage(1)
            }}
            placeholder={activeTab.placeholder}
            aria-label={activeTab.placeholder}
            className="h-12 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/12 shadow-[var(--shadow-card)]"
          />
          {rawQuery && (
            <button
              type="button"
              onClick={() => {
                setRawQuery("")
                setPage(1)
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-subtle hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Search categories">
          {SEARCH_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={type === tab.id}
              onClick={() => {
                setType(tab.id)
                setPage(1)
              }}
              className={cn(
                "rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                type === tab.id
                  ? "border-forest bg-forest text-ivory"
                  : "border-border bg-surface text-ink-muted hover:text-ink hover:border-border-strong"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {!debouncedQuery ? (
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="Search your neighborhood"
          description="Type a keyword or neighbor's name above to search posts, residents, events, or polls in your neighborhood."
        />
      ) : searchQuery.isLoading ? (
        <div className="space-y-4">
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : searchQuery.isError ? (
        <ErrorState
          message={
            searchQuery.error instanceof Error
              ? searchQuery.error.message
              : "Search request failed."
          }
          onRetry={() => searchQuery.refetch()}
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title={`No ${type} matched "${debouncedQuery}"`}
          description={`Results only include content from residents in ${user?.neighborhood || "your neighborhood"}. Try another term or category.`}
        />
      ) : (
        <div className="space-y-4">
          <p className="text-xs font-medium text-ink-subtle tabular-nums">
            {total} {total === 1 ? "result" : "results"} in {activeTab.label.toLowerCase()}
          </p>

          {type === "users" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {results.map((item) => {
                const neighbor = item as UserSummary & { type: "user" }
                return (
                  <Link
                    key={neighbor._id}
                    to={`/app/profile/${neighbor._id}`}
                    className="flex items-start gap-3.5 rounded-xl border border-border bg-surface p-4 hover:border-forest/40 transition-colors shadow-[var(--shadow-card)]"
                  >
                    <Avatar src={neighbor.avatar} name={neighbor.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-ink truncate">{neighbor.name}</p>
                      {neighbor.neighborhood && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle truncate">
                          <MapPin className="h-3 w-3 text-terracotta shrink-0" />
                          {neighbor.neighborhood}
                        </p>
                      )}
                      {neighbor.bio && (
                        <p className="mt-1.5 text-xs text-ink-muted line-clamp-2 leading-relaxed">
                          {neighbor.bio}
                        </p>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}

          {type === "posts" && (
            <div className="space-y-4">
              {results.map((item) => (
                <PostCard key={item._id} post={item as Post} />
              ))}
            </div>
          )}

          {type === "events" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {results.map((item) => (
                <EventCard key={item._id} event={item as CommunityEvent} />
              ))}
            </div>
          )}

          {type === "polls" && (
            <div className="space-y-4">
              {results.map((item) => (
                <PollCard key={item._id} poll={item as Poll} />
              ))}
            </div>
          )}

          <PaginationBar
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(next) => {
              setPage(next)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            isLoading={searchQuery.isFetching}
          />
        </div>
      )}
    </div>
  )
}
