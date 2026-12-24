import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Play,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { socialApi } from "@/lib/api/social.api"
import { postsApi } from "@/lib/api/posts.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { useSavedIds, useToggleBookmark } from "@/features/bookmarks/useBookmarks"
import { CommentSection } from "@/features/comments/CommentSection"
import { EditPostModal } from "./EditPostModal"
import { Avatar } from "@/components/ui/Avatar"
import { DropdownMenu } from "@/components/ui/DropdownMenu"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { MediaLightbox } from "@/components/shared/MediaLightbox"
import { cn, formatRelativeTime, isVideoUrl } from "@/lib/utils/format"
import type { Post } from "@/types/api"

interface PostCardProps {
  post: Post
  onDeleted?: () => void
}

export function PostCard({ post, onDeleted }: PostCardProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { savedSet } = useSavedIds()
  const toggleBookmark = useToggleBookmark()

  const [showComments, setShowComments] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const isOwner = Boolean(user?._id && post.author?._id && user._id === post.author._id)
  const isSaved = savedSet.has(post._id)
  const media = post.media ?? []

  const likeCountQuery = useQuery({
    queryKey: queryKeys.social.likeCount(post._id),
    queryFn: ({ signal }) => socialApi.getLikeCount(post._id, signal),
    staleTime: 60 * 1000,
  })

  const likeStatusQuery = useQuery({
    queryKey: queryKeys.social.likeStatus(post._id),
    queryFn: ({ signal }) => socialApi.getLikeStatus(post._id, signal),
    staleTime: 60 * 1000,
  })

  const likeMutation = useMutation({
    mutationFn: () => socialApi.toggleLike(post._id),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.social.likeCount(post._id) })
      await queryClient.cancelQueries({ queryKey: queryKeys.social.likeStatus(post._id) })

      const prevCount = queryClient.getQueryData<{ count: number }>(
        queryKeys.social.likeCount(post._id)
      )
      const prevStatus = queryClient.getQueryData<{ liked: boolean }>(
        queryKeys.social.likeStatus(post._id)
      )

      const currentlyLiked = prevStatus?.liked ?? false
      const currentCount = prevCount?.count ?? 0

      queryClient.setQueryData(queryKeys.social.likeStatus(post._id), {
        liked: !currentlyLiked,
      })
      queryClient.setQueryData(queryKeys.social.likeCount(post._id), {
        count: Math.max(0, currentCount + (currentlyLiked ? -1 : 1)),
      })

      return { prevCount, prevStatus }
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prevCount) {
        queryClient.setQueryData(queryKeys.social.likeCount(post._id), ctx.prevCount)
      }
      if (ctx?.prevStatus) {
        queryClient.setQueryData(queryKeys.social.likeStatus(post._id), ctx.prevStatus)
      }
      toast.error(err instanceof Error ? err.message : "Could not update like.")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.social.likeCount(post._id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.social.likeStatus(post._id) })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => postsApi.deletePost(post._id),
    onSuccess: () => {
      setDeleteOpen(false)
      toast.success("Post deleted.")
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.myPosts })
      queryClient.invalidateQueries({ queryKey: queryKeys.bookmarks.feed })
      onDeleted?.()
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to delete post.")
    },
  })

  const liked = likeStatusQuery.data?.liked ?? false
  const likeCount = likeCountQuery.data?.count ?? 0

  const openMediaAt = (idx: number) => {
    setLightboxIndex(idx)
    setLightboxOpen(true)
  }

  return (
    <article className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={`/app/profile/${post.author?._id}`} className="shrink-0">
            <Avatar src={post.author?.avatar} name={post.author?.name} size="md" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <Link
                to={`/app/profile/${post.author?._id}`}
                className="text-sm font-bold text-ink hover:text-forest hover:underline truncate"
              >
                {post.author?.name || "Neighbor"}
              </Link>
              <span className="text-xs text-ink-subtle shrink-0">
                · {formatRelativeTime(post.createdAt)}
              </span>
            </div>
            {(post.author?.neighborhood || post.author?.city) && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle truncate">
                <MapPin className="h-3 w-3 text-terracotta shrink-0" />
                <span className="truncate">
                  {[post.author?.neighborhood, post.author?.city].filter(Boolean).join(", ")}
                </span>
              </p>
            )}
          </div>
        </div>

        <DropdownMenu
          trigger={
            <button
              type="button"
              aria-label="Post options"
              className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-muted hover:text-ink transition-colors"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          }
          items={[
            {
              label: isSaved ? "Remove bookmark" : "Save post",
              icon: <Bookmark className="h-4 w-4" />,
              onClick: () => toggleBookmark.mutate(post._id),
            },
            ...(isOwner
              ? [
                  {
                    label: "Edit post",
                    icon: <Pencil className="h-4 w-4" />,
                    onClick: () => setEditOpen(true),
                  },
                  {
                    label: "Delete post",
                    icon: <Trash2 className="h-4 w-4" />,
                    danger: true,
                    onClick: () => setDeleteOpen(true),
                  },
                ]
              : []),
          ]}
        />
      </div>

      {/* Text Content */}
      {post.content && (
        <p className="mt-3 text-[15px] leading-relaxed text-ink whitespace-pre-wrap break-words">
          {post.content}
        </p>
      )}

      {/* Media Gallery */}
      {media.length > 0 && (
        <div
          className={cn(
            "mt-3.5 grid gap-1.5 overflow-hidden rounded-xl border border-border",
            media.length === 1 && "grid-cols-1",
            media.length === 2 && "grid-cols-2",
            media.length >= 3 && "grid-cols-2"
          )}
        >
          {media.slice(0, 5).map((url, idx) => {
            const video = isVideoUrl(url)
            const spanFirst = media.length === 3 && idx === 0
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => openMediaAt(idx)}
                className={cn(
                  "group relative overflow-hidden bg-surface-muted focus-visible:outline-inset",
                  media.length === 1 ? "max-h-[460px] w-full aspect-[4/3]" : "aspect-[4/3]",
                  spanFirst && "col-span-2 aspect-[16/9]"
                )}
                aria-label={`View attachment ${idx + 1} of ${media.length}`}
              >
                {video ? (
                  <>
                    <video
                      src={url}
                      className="h-full w-full object-cover"
                      muted
                      playsInline
                      preload="metadata"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35 transition-colors">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-forest shadow-md">
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      </span>
                    </span>
                  </>
                ) : (
                  <img
                    src={url}
                    alt={`Post media ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Actions */}
      <div className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-border/70">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => likeMutation.mutate()}
            disabled={likeMutation.isPending}
            aria-label={liked ? "Unlike post" : "Like post"}
            aria-pressed={liked}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
              liked
                ? "text-terracotta bg-terracotta-soft"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            )}
          >
            <Heart className={cn("h-4 w-4", liked && "fill-current")} />
            <span className="tabular-nums">{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((prev) => !prev)}
            aria-expanded={showComments}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
              showComments
                ? "text-forest bg-forest-soft"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            )}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Comment</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => toggleBookmark.mutate(post._id)}
          aria-label={isSaved ? "Remove from saved" : "Save post"}
          aria-pressed={isSaved}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
            isSaved
              ? "text-forest bg-forest-soft"
              : "text-ink-muted hover:bg-surface-muted hover:text-ink"
          )}
        >
          <Bookmark className={cn("h-4 w-4", isSaved && "fill-current")} />
          <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
        </button>
      </div>

      {/* Comments */}
      {showComments && <CommentSection itemId={post._id} />}

      {/* Modals */}
      <MediaLightbox
        media={media}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setLightboxIndex}
      />
      <EditPostModal post={post} open={editOpen} onClose={() => setEditOpen(false)} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete this post?"
        description="This permanently removes the post and its uploaded media from your neighborhood feed."
        confirmLabel="Delete post"
        isLoading={deleteMutation.isPending}
      />
    </article>
  )
}
