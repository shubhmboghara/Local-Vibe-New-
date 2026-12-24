import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Bookmark } from "lucide-react"
import { bookmarksApi } from "@/lib/api/bookmarks.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { PostCard } from "@/features/posts/PostCard"
import { EventCard } from "@/features/events/EventCard"
import { PollCard } from "@/features/polls/PollCard"
import { PostSkeleton } from "@/components/ui/Skeleton"
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { cn } from "@/lib/utils/format"
import type { CommunityEvent, Poll, Post } from "@/types/api"

const PAGE_SIZE = 20

export function SavedPage() {
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<"all" | "post" | "event" | "poll">("all")

  const savedQuery = useQuery({
    queryKey: [...queryKeys.bookmarks.feed, page],
    queryFn: ({ signal }) => bookmarksApi.getSavedFeed(page, PAGE_SIZE, signal),
  })

  const rawItems = savedQuery.data?.items ?? []
  const items =
    filter === "all" ? rawItems : rawItems.filter((item) => item.type === filter)
  const total = savedQuery.data?.pagination?.total ?? rawItems.length

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
          Saved Items
        </h1>
        <p className="text-sm text-ink-muted">
          Posts, events, and polls you bookmarked for later reference.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: "All saved" },
            { id: "post", label: "Posts" },
            { id: "event", label: "Events" },
            { id: "poll", label: "Polls" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              filter === tab.id
                ? "border-forest bg-forest-soft text-forest"
                : "border-border bg-surface text-ink-muted hover:text-ink"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {savedQuery.isLoading ? (
        <div className="space-y-4">
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : savedQuery.isError ? (
        <ErrorState
          message={
            savedQuery.error instanceof Error
              ? savedQuery.error.message
              : "Could not load saved items."
          }
          onRetry={() => savedQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" />}
          title="No saved items here yet"
          description="Tap the bookmark icon on any post, event, or poll to keep it handy in this list."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            if (item.type === "event") {
              return <EventCard key={`event-${item._id}`} event={item as CommunityEvent} />
            }
            if (item.type === "poll") {
              return <PollCard key={`poll-${item._id}`} poll={item as Poll} />
            }
            return <PostCard key={`post-${item._id}`} post={item as Post} />
          })}

          <PaginationBar
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(next) => {
              setPage(next)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            isLoading={savedQuery.isFetching}
          />
        </div>
      )}
    </div>
  )
}
