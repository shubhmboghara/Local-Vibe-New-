import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Plus, Vote } from "lucide-react"
import { pollsApi } from "@/lib/api/polls.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { PollCard } from "./PollCard"
import { CreatePollModal } from "./CreatePollModal"
import { Button } from "@/components/ui/Button"
import { PostSkeleton } from "@/components/ui/Skeleton"
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { cn } from "@/lib/utils/format"

const PAGE_SIZE = 15

export function PollsPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<"neighborhood" | "mine">("neighborhood")
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setCreateOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete("create")
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const pollsQuery = useQuery({
    queryKey: [
      ...(tab === "neighborhood" ? queryKeys.polls.feed : queryKeys.polls.myPolls),
      page,
    ],
    queryFn: ({ signal }) =>
      tab === "neighborhood"
        ? pollsApi.getFeed(page, PAGE_SIZE, signal)
        : pollsApi.getMyPolls(page, PAGE_SIZE, signal),
  })

  const polls = pollsQuery.data?.polls ?? []
  const total = pollsQuery.data?.pagination?.total ?? polls.length

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
            Community Polls
          </h1>
          <p className="text-sm text-ink-muted">
            Gather opinions and decide together with neighbors in {user?.neighborhood}.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New poll
        </Button>
      </header>

      <div className="inline-flex rounded-lg border border-border bg-surface p-1">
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
          Neighborhood polls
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
          My polls
        </button>
      </div>

      {pollsQuery.isLoading ? (
        <div className="space-y-4">
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : pollsQuery.isError ? (
        <ErrorState
          message={
            pollsQuery.error instanceof Error
              ? pollsQuery.error.message
              : "Unable to load polls."
          }
          onRetry={() => pollsQuery.refetch()}
        />
      ) : polls.length === 0 ? (
        <EmptyState
          icon={<Vote className="h-5 w-5" />}
          title={tab === "mine" ? "You haven't created a poll yet" : "No neighborhood polls yet"}
          description="Ask a quick question and let neighbors vote on single or multiple choices."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Create first poll
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {polls.map((poll) => (
            <PollCard key={poll._id} poll={poll} />
          ))}
          <PaginationBar
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(next) => {
              setPage(next)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            isLoading={pollsQuery.isFetching}
          />
        </div>
      )}

      <CreatePollModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => setPage(1)}
      />
    </div>
  )
}
