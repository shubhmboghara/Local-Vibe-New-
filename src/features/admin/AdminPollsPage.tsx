import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Clock, Search, StopCircle, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { adminApi } from "@/lib/api/admin.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useDebounce } from "@/hooks/useDebounce"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/FormControls"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { TableRowsSkeleton } from "@/components/ui/Skeleton"
import { ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { formatShortDate, getTimeRemaining } from "@/lib/utils/format"
import type { Poll } from "@/types/api"

const PAGE_SIZE = 10

export function AdminPollsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [endTarget, setEndTarget] = useState<Poll | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Poll | null>(null)
  const debouncedSearch = useDebounce(search.trim(), 300)

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  }

  const pollsQuery = useQuery({
    queryKey: queryKeys.admin.polls(params),
    queryFn: ({ signal }) => adminApi.getPolls(params, signal),
  })

  const endMutation = useMutation({
    mutationFn: (pollId: string) => adminApi.endPoll(pollId),
    onSuccess: () => {
      setEndTarget(null)
      toast.success("Poll closed early.")
      queryClient.invalidateQueries({ queryKey: ["admin", "polls"] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not close poll."),
  })

  const deleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminApi.deletePoll(id, reason),
    onSuccess: () => {
      setDeleteTarget(null)
      toast.success("Poll removed.")
      queryClient.invalidateQueries({ queryKey: ["admin", "polls"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete poll."),
  })

  const polls = pollsQuery.data?.polls ?? []
  const total = pollsQuery.data?.pagination.total ?? 0

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Polls Moderation</h1>
        <p className="text-sm text-ink-muted">
          Monitor neighborhood polls, close voting early when needed, or remove policy-violating polls.
        </p>
      </header>

      <div className="rounded-xl border border-border bg-surface p-4 max-w-md">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search poll question…"
            className="pl-9"
          />
        </div>
      </div>

      {pollsQuery.isError ? (
        <ErrorState
          message={pollsQuery.error instanceof Error ? pollsQuery.error.message : "Failed to load polls."}
          onRetry={() => pollsQuery.refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-ink-subtle border-b border-border">
                <tr>
                  <th className="px-4 py-3">Question</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Votes</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pollsQuery.isLoading ? (
                  <TableRowsSkeleton rows={6} cols={6} />
                ) : polls.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-subtle">
                      No polls found.
                    </td>
                  </tr>
                ) : (
                  polls.map((poll) => {
                    const status = getTimeRemaining(poll.expiresAt)
                    return (
                      <tr key={poll._id} className="hover:bg-surface-subtle/40">
                        <td className="px-4 py-3 max-w-sm">
                          <p className="text-xs font-semibold text-ink line-clamp-2">{poll.question}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                          {poll.author?.name || "Unknown"}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-ink tabular-nums">
                          {poll.totalVotes}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={status.expired ? "neutral" : "success"}>
                            <Clock className="h-3 w-3" />
                            {status.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                          {formatShortDate(poll.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {!status.expired && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEndTarget(poll)}
                            >
                              <StopCircle className="h-3.5 w-3.5" />
                              End early
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger hover:bg-danger-soft ml-1"
                            onClick={() => setDeleteTarget(poll)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </Button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <PaginationBar
              page={page}
              limit={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              isLoading={pollsQuery.isFetching}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(endTarget)}
        onClose={() => setEndTarget(null)}
        onConfirm={() => {
          if (endTarget) endMutation.mutate(endTarget._id)
        }}
        title="End this poll early?"
        description="Sets the poll expiration timestamp to now so no further votes are accepted."
        confirmLabel="End poll"
        variant="primary"
        isLoading={endMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(reason) => {
          if (deleteTarget) deleteMutation.mutate({ id: deleteTarget._id, reason })
        }}
        title="Remove this poll?"
        description="Permanently removes this poll and its comments."
        confirmLabel="Remove poll"
        withReason
        reasonLabel="Removal reason (sent to author)"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
