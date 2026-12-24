import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Send, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { socialApi } from "@/lib/api/social.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Skeleton } from "@/components/ui/Skeleton"
import { formatRelativeTime } from "@/lib/utils/format"

const MAX_COMMENT_LENGTH = 100

interface CommentSectionProps {
  itemId: string
  limit?: number
}

export function CommentSection({ itemId, limit = 10 }: CommentSectionProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [content, setContent] = useState("")
  const [page, setPage] = useState(1)

  const commentsQuery = useQuery({
    queryKey: [...queryKeys.social.comments(itemId), page],
    queryFn: ({ signal }) => socialApi.getComments(itemId, page, limit, signal),
  })

  const addMutation = useMutation({
    mutationFn: (text: string) => socialApi.addComment(itemId, text),
    onSuccess: () => {
      setContent("")
      setPage(1)
      queryClient.invalidateQueries({ queryKey: queryKeys.social.comments(itemId) })
      toast.success("Comment posted.")
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not add comment.")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => socialApi.deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.social.comments(itemId) })
      toast.success("Comment removed.")
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not delete comment.")
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed || trimmed.length > MAX_COMMENT_LENGTH || addMutation.isPending) return
    addMutation.mutate(trimmed)
  }

  const comments = commentsQuery.data?.comments ?? []
  const pagination = commentsQuery.data?.pagination
  const totalPages = pagination?.totalPages ?? Math.ceil((pagination?.total ?? 0) / limit)

  return (
    <div className="border-t border-border pt-3.5 mt-3 space-y-3.5">
      {/* Add comment form */}
      <form onSubmit={handleSubmit} className="flex items-start gap-2.5">
        <Avatar src={user?.avatar} name={user?.name} size="xs" className="mt-1" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={MAX_COMMENT_LENGTH}
              placeholder="Write a comment (max 100 chars)…"
              aria-label="Comment content"
              className="h-9 flex-1 min-w-0 rounded-lg border border-border-strong bg-surface-subtle/60 px-3 text-sm text-ink placeholder:text-ink-subtle focus:bg-surface focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/10"
            />
            <Button
              type="submit"
              size="sm"
              className="h-9 px-3 shrink-0"
              disabled={!content.trim() || addMutation.isPending}
              isLoading={addMutation.isPending}
              aria-label="Send comment"
            >
              {!addMutation.isPending && <Send className="h-3.5 w-3.5" />}
            </Button>
          </div>
          {content.length > 0 && (
            <p className="mt-1 text-right text-[11px] text-ink-subtle tabular-nums">
              {content.length} / {MAX_COMMENT_LENGTH}
            </p>
          )}
        </div>
      </form>

      {/* Comments list */}
      {commentsQuery.isLoading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-4/5" />
        </div>
      ) : commentsQuery.isError ? (
        <p className="text-xs text-danger">
          Could not load comments right now.
        </p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-ink-subtle">No comments yet. Be the first to reply.</p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((comment) => {
            const isOwner = user?._id === comment.author?._id
            return (
              <div key={comment._id} className="flex items-start gap-2.5 group">
                <Link to={`/app/profile/${comment.author?._id}`} className="shrink-0 mt-0.5">
                  <Avatar src={comment.author?.avatar} name={comment.author?.name} size="xs" />
                </Link>
                <div className="min-w-0 flex-1 rounded-xl bg-surface-subtle px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Link
                        to={`/app/profile/${comment.author?._id}`}
                        className="text-xs font-semibold text-ink hover:underline truncate"
                      >
                        {comment.author?.name || "Neighbor"}
                      </Link>
                      <span className="text-[11px] text-ink-subtle shrink-0">
                        · {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(comment._id)}
                        aria-label="Delete comment"
                        className="rounded p-1 text-ink-subtle hover:text-danger hover:bg-danger-soft transition-colors opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-ink break-words leading-snug">
                    {comment.content}
                  </p>
                </div>
              </div>
            )
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Newer
              </Button>
              <span className="text-[11px] text-ink-subtle tabular-nums">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Older
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
