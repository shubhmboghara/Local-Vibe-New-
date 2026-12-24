import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { adminApi } from "@/lib/api/admin.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useDebounce } from "@/hooks/useDebounce"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/FormControls"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { TableRowsSkeleton } from "@/components/ui/Skeleton"
import { ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { formatShortDate } from "@/lib/utils/format"
import type { Post } from "@/types/api"

const PAGE_SIZE = 10

export function AdminPostsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<Post | null>(null)
  const debouncedSearch = useDebounce(search.trim(), 300)

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  }

  const postsQuery = useQuery({
    queryKey: queryKeys.admin.posts(params),
    queryFn: ({ signal }) => adminApi.getPosts(params, signal),
  })

  const deleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminApi.deletePost(id, reason),
    onSuccess: () => {
      setTarget(null)
      toast.success("Post removed and author notified by email.")
      queryClient.invalidateQueries({ queryKey: ["admin", "posts"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete post."),
  })

  const posts = postsQuery.data?.posts ?? []
  const total = postsQuery.data?.pagination.total ?? 0

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Posts Moderation</h1>
        <p className="text-sm text-ink-muted">
          Review neighborhood posts across the platform. Removing a post emails the author with your reason.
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
            placeholder="Search post content…"
            className="pl-9"
          />
        </div>
      </div>

      {postsQuery.isError ? (
        <ErrorState
          message={postsQuery.error instanceof Error ? postsQuery.error.message : "Failed to load posts."}
          onRetry={() => postsQuery.refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-ink-subtle border-b border-border">
                <tr>
                  <th className="px-4 py-3">Content</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Media</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {postsQuery.isLoading ? (
                  <TableRowsSkeleton rows={6} cols={5} />
                ) : posts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-subtle">
                      No posts found.
                    </td>
                  </tr>
                ) : (
                  posts.map((post) => (
                    <tr key={post._id} className="hover:bg-surface-subtle/40">
                      <td className="px-4 py-3 max-w-md">
                        <p className="text-xs text-ink line-clamp-2 leading-relaxed">
                          {post.content || <span className="italic text-ink-subtle">Media only</span>}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-[140px]">
                          <Avatar src={post.author?.avatar} name={post.author?.name} size="xs" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-ink truncate">
                              {post.author?.name || "Deleted user"}
                            </p>
                            <p className="text-[11px] text-ink-subtle truncate">
                              {post.author?.neighborhood}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted tabular-nums">
                        {post.media?.length ?? 0} files
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                        {formatShortDate(post.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-danger-soft"
                          onClick={() => setTarget(post)}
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
              isLoading={postsQuery.isFetching}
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
        title="Remove this post?"
        description="This deletes the post and cascades to its comments, likes, and bookmarks."
        confirmLabel="Remove post"
        withReason
        reasonLabel="Removal reason (sent to author)"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
