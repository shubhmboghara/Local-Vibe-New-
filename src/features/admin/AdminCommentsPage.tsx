import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Search, Trash2 } from "lucide-react"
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
import { formatShortDate } from "@/lib/utils/format"
import type { CommentItem } from "@/types/api"

const PAGE_SIZE = 15

export function AdminCommentsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<CommentItem | null>(null)
  const debouncedSearch = useDebounce(search.trim(), 300)

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  }

  const commentsQuery = useQuery({
    queryKey: queryKeys.admin.comments(params),
    queryFn: ({ signal }) => adminApi.getComments(params, signal),
  })

  const deleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminApi.deleteComment(id, reason),
    onSuccess: () => {
      setTarget(null)
      toast.success("Comment removed.")
      queryClient.invalidateQueries({ queryKey: ["admin", "comments"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete comment."),
  })

  const comments = commentsQuery.data?.comments ?? []
  const total = commentsQuery.data?.pagination.total ?? 0

  const getParentSummary = (comment: CommentItem): string => {
    if (!comment.post || typeof comment.post === "string") return "Removed item"
    return (
      comment.post.content ||
      comment.post.title ||
      comment.post.question ||
      "Untitled item"
    )
  }

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Comments Moderation</h1>
        <p className="text-sm text-ink-muted">
          Review comments across posts, events, and polls and remove abusive entries.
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
            placeholder="Search comment text…"
            className="pl-9"
          />
        </div>
      </div>

      {commentsQuery.isError ? (
        <ErrorState
          message={commentsQuery.error instanceof Error ? commentsQuery.error.message : "Failed to load comments."}
          onRetry={() => commentsQuery.refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-ink-subtle border-b border-border">
                <tr>
                  <th className="px-4 py-3">Comment</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">On</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {commentsQuery.isLoading ? (
                  <TableRowsSkeleton rows={6} cols={5} />
                ) : comments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-subtle">
                      No comments found.
                    </td>
                  </tr>
                ) : (
                  comments.map((comment) => (
                    <tr key={comment._id} className="hover:bg-surface-subtle/40">
                      <td className="px-4 py-3 max-w-sm">
                        <p className="text-xs text-ink break-words">{comment.content}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-ink whitespace-nowrap">
                        {comment.author?.name || "Unknown"}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="flex items-center gap-2">
                          <Badge tone="neutral">{comment.onModel || "Post"}</Badge>
                          <span className="text-xs text-ink-subtle truncate">
                            {getParentSummary(comment)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                        {formatShortDate(comment.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-danger-soft"
                          onClick={() => setTarget(comment)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      </td>
                    </tr>
                  ))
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
              isLoading={commentsQuery.isFetching}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={(reason) => {
          if (target) deleteMutation.mutate({ id: target._id, reason })
        }}
        title="Remove this comment?"
        description="Deletes the comment permanently and notifies the author if email is configured."
        confirmLabel="Remove comment"
        withReason
        reasonLabel="Removal reason (sent to author)"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
