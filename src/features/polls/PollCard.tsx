import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Bookmark,
  Check,
  Clock,
  MessageCircle,
  MoreHorizontal,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { pollsApi } from "@/lib/api/polls.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { useSavedIds, useToggleBookmark } from "@/features/bookmarks/useBookmarks"
import { CommentSection } from "@/features/comments/CommentSection"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { DropdownMenu } from "@/components/ui/DropdownMenu"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { cn, formatRelativeTime, getTimeRemaining } from "@/lib/utils/format"
import type { Poll } from "@/types/api"

interface PollCardProps {
  poll: Poll
}

export function PollCard({ poll }: PollCardProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { savedSet } = useSavedIds()
  const toggleBookmark = useToggleBookmark()
  const [votingIndex, setVotingIndex] = useState<number | null>(null)
  const [showComments, setShowComments] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const currentUserId = user?._id ? String(user._id) : ""
  const isOwner = Boolean(currentUserId && poll.author?._id && String(poll.author._id) === currentUserId)
  const isSaved = savedSet.has(poll._id)
  const timeInfo = getTimeRemaining(poll.expiresAt)

  const votedOptionIndexes = new Set<number>()
  poll.options.forEach((opt, idx) => {
    if (opt.votes?.some((voterId) => String(voterId) === currentUserId)) {
      votedOptionIndexes.add(idx)
    }
  })

  const hasVotedAny = votedOptionIndexes.size > 0 || Boolean(poll.userVoted)
  const totalVotes = Math.max(
    poll.totalVotes || 0,
    poll.options.reduce((sum, opt) => sum + (opt.votes?.length ?? 0), 0)
  )

  const voteMutation = useMutation({
    mutationFn: (optionIndex: number) => pollsApi.vote(poll._id, optionIndex),
    onMutate: (optionIndex) => {
      setVotingIndex(optionIndex)
    },
    onSuccess: () => {
      toast.success("Your vote has been recorded.")
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.myPolls })
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.detail(poll._id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.results(poll._id) })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not record your vote.")
    },
    onSettled: () => {
      setVotingIndex(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => pollsApi.deletePoll(poll._id),
    onSuccess: () => {
      setDeleteOpen(false)
      toast.success("Poll deleted.")
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.myPolls })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to delete poll.")
    },
  })

  const showResults = hasVotedAny || timeInfo.expired

  return (
    <article className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={`/app/profile/${poll.author?._id}`} className="shrink-0">
            <Avatar src={poll.author?.avatar} name={poll.author?.name} size="sm" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={`/app/profile/${poll.author?._id}`}
                className="text-sm font-bold text-ink hover:text-forest hover:underline truncate"
              >
                {poll.author?.name || "Neighbor"}
              </Link>
              <span className="text-xs text-ink-subtle">
                · {formatRelativeTime(poll.createdAt)}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <Badge tone={timeInfo.expired ? "neutral" : "forest"}>
                <Clock className="h-3 w-3" />
                {timeInfo.label}
              </Badge>
              {poll.allowMultipleVotes && (
                <Badge tone="terracotta">Multiple choice</Badge>
              )}
            </div>
          </div>
        </div>

        <DropdownMenu
          trigger={
            <button
              type="button"
              aria-label="Poll options"
              className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-muted hover:text-ink"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          }
          items={[
            {
              label: isSaved ? "Remove bookmark" : "Save poll",
              icon: <Bookmark className="h-4 w-4" />,
              onClick: () => toggleBookmark.mutate(poll._id),
            },
            ...(isOwner
              ? [
                  {
                    label: "Delete poll",
                    icon: <Trash2 className="h-4 w-4" />,
                    danger: true,
                    onClick: () => setDeleteOpen(true),
                  },
                ]
              : []),
          ]}
        />
      </div>

      {/* Question */}
      <h3 className="text-[17px] font-bold tracking-tight text-ink leading-snug">
        {poll.question}
      </h3>

      {/* Options */}
      <div className="space-y-2.5">
        {poll.options.map((option, idx) => {
          const voteCount = option.votes?.length ?? 0
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0
          const userSelectedThis = votedOptionIndexes.has(idx)
          const canVoteThis =
            !timeInfo.expired &&
            !userSelectedThis &&
            (poll.allowMultipleVotes || !hasVotedAny) &&
            !voteMutation.isPending

          return (
            <button
              key={option._id || `${poll._id}-${idx}`}
              type="button"
              disabled={!canVoteThis}
              onClick={() => voteMutation.mutate(idx)}
              className={cn(
                "relative w-full overflow-hidden rounded-lg border text-left transition-colors",
                userSelectedThis
                  ? "border-forest bg-forest-soft/35"
                  : canVoteThis
                    ? "border-border-strong bg-surface hover:border-forest hover:bg-forest-soft/20"
                    : "border-border bg-surface-subtle/50 cursor-default"
              )}
            >
              {showResults && (
                <div
                  className={cn(
                    "absolute inset-y-0 left-0 transition-all duration-300",
                    userSelectedThis ? "bg-forest/15" : "bg-surface-muted"
                  )}
                  style={{ width: `${percentage}%` }}
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {userSelectedThis && (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-forest text-ivory">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                  <span className="text-sm font-medium text-ink break-words">
                    {option.text}
                  </span>
                </div>

                {votingIndex === idx ? (
                  <span className="text-xs font-semibold text-forest shrink-0">Saving…</span>
                ) : showResults ? (
                  <span className="text-xs font-bold text-ink tabular-nums shrink-0">
                    {percentage}%
                    <span className="ml-1.5 font-normal text-ink-subtle">({voteCount})</span>
                  </span>
                ) : null}
              </div>
            </button>
          )
        })}
      </div>

      {/* Footer Meta */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <div className="flex items-center gap-3 text-xs text-ink-subtle tabular-nums">
          <span>
            <strong className="text-ink">{totalVotes}</strong>{" "}
            {totalVotes === 1 ? "vote" : "votes"}
          </span>
          {poll.duration && <span>· {poll.duration}</span>}
          {!timeInfo.expired && hasVotedAny && poll.allowMultipleVotes && (
            <span className="text-forest font-medium">· You can pick more options</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowComments((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
              showComments
                ? "bg-forest-soft text-forest"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            )}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Discuss</span>
          </button>

          <button
            type="button"
            onClick={() => toggleBookmark.mutate(poll._id)}
            aria-label={isSaved ? "Remove bookmark" : "Save poll"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
              isSaved
                ? "bg-forest-soft text-forest"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            )}
          >
            <Bookmark className={cn("h-3.5 w-3.5", isSaved && "fill-current")} />
          </button>
        </div>
      </div>

      {showComments && <CommentSection itemId={poll._id} />}

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete this poll?"
        description="This permanently removes the poll and all recorded votes."
        confirmLabel="Delete poll"
        isLoading={deleteMutation.isPending}
      />
    </article>
  )
}
