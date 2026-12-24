import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  Pencil,
  Trash2,
  User as UserIcon,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { eventsApi } from "@/lib/api/events.api"
import { socialApi } from "@/lib/api/social.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { useSavedIds, useToggleBookmark } from "@/features/bookmarks/useBookmarks"
import { CommentSection } from "@/features/comments/CommentSection"
import { getCategoryTone } from "./EventCard"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { Skeleton } from "@/components/ui/Skeleton"
import { ErrorState } from "@/components/shared/FeedbackStates"
import { cn, formatFullDate, isSafeHttpUrl } from "@/lib/utils/format"

export function EventDetailPage() {
  const { eventId = "" } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { savedSet } = useSavedIds()
  const toggleBookmark = useToggleBookmark()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const eventQuery = useQuery({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: ({ signal }) => eventsApi.getEventById(eventId, signal),
    enabled: Boolean(eventId),
  })

  const likeCountQuery = useQuery({
    queryKey: queryKeys.social.likeCount(eventId),
    queryFn: ({ signal }) => socialApi.getLikeCount(eventId, signal),
    enabled: Boolean(eventId),
  })

  const likeStatusQuery = useQuery({
    queryKey: queryKeys.social.likeStatus(eventId),
    queryFn: ({ signal }) => socialApi.getLikeStatus(eventId, signal),
    enabled: Boolean(eventId),
  })

  const likeMutation = useMutation({
    mutationFn: () => socialApi.toggleLike(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.social.likeCount(eventId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.social.likeStatus(eventId) })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not update like.")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => eventsApi.deleteEvent(eventId),
    onSuccess: () => {
      toast.success("Event deleted.")
      queryClient.invalidateQueries({ queryKey: queryKeys.events.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.events.myEvents })
      navigate("/app/events", { replace: true })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not delete event.")
    },
  })

  if (eventQuery.isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Link
          to="/app/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-forest"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <ErrorState
          message={
            eventQuery.error instanceof Error
              ? eventQuery.error.message
              : "Event not found."
          }
          onRetry={() => eventQuery.refetch()}
        />
      </div>
    )
  }

  const event = eventQuery.data
  const isOwner = Boolean(user?._id && event.author?._id && user._id === event.author._id)
  const safeExternalUrl = isSafeHttpUrl(event.registrationLink)
  const liked = likeStatusQuery.data?.liked ?? false
  const likeCount = likeCountQuery.data?.count ?? 0
  const isSaved = savedSet.has(event._id)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/app/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-forest transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>

        {isOwner && (
          <div className="flex items-center gap-2">
            <Link to={`/app/events/${event._id}/edit`}>
              <Button variant="outline" size="sm">
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              className="text-danger border-danger/25 hover:bg-danger-soft"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        )}
      </div>

      <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
        {event.banner && (
          <div className="aspect-[16/9] max-h-[380px] w-full overflow-hidden bg-surface-muted border-b border-border">
            <img
              src={event.banner}
              alt={event.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-5 sm:p-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getCategoryTone(event.category)}>{event.category}</Badge>
              {event.author?.neighborhood && (
                <span className="text-xs font-medium text-ink-subtle">
                  {event.author.neighborhood}
                  {event.author.city ? `, ${event.author.city}` : ""}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
              {event.title}
            </h1>
          </div>

          {/* Schedule & Location Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border bg-ivory/70 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-terracotta-soft text-terracotta">
                <CalendarDays className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  Date
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">
                  {formatFullDate(event.date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-forest">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  Time
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5 tabular-nums">
                  {event.startTime} – {event.endTime}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-forest">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  Venue
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">{event.venue}</p>
                {event.location && (
                  <p className="text-xs text-ink-muted mt-0.5">{event.location}</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-muted">
                {event.maxParticipants && event.maxParticipants > 0 ? (
                  <Users className="h-4 w-4" />
                ) : (
                  <UserIcon className="h-4 w-4" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  {event.maxParticipants && event.maxParticipants > 0
                    ? "Capacity"
                    : "Organizer"}
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">
                  {event.maxParticipants && event.maxParticipants > 0
                    ? `${event.maxParticipants} participants (informational)`
                    : event.organizer || event.author?.name || "Community organizer"}
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-ink">About this event</h2>
            <p className="text-[15px] text-ink-muted leading-relaxed whitespace-pre-wrap">
              {event.description}
            </p>
          </div>

          {/* Organizer + External Link */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-5">
            <Link
              to={`/app/profile/${event.author?._id}`}
              className="flex items-center gap-3 hover:opacity-90"
            >
              <Avatar src={event.author?.avatar} name={event.author?.name} size="md" />
              <div>
                <p className="text-xs text-ink-subtle">Posted by</p>
                <p className="text-sm font-bold text-ink">
                  {event.organizer || event.author?.name}
                </p>
              </div>
            </Link>

            {safeExternalUrl && (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex"
              >
                <Button variant="terracotta">
                  External registration
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            )}
          </div>

          {/* Like / Save */}
          <div className="flex items-center gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => likeMutation.mutate()}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                liked
                  ? "bg-terracotta-soft text-terracotta"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-current")} />
              <span className="tabular-nums">{likeCount}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark.mutate(event._id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                isSaved
                  ? "bg-forest-soft text-forest"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <Bookmark className={cn("h-4 w-4", isSaved && "fill-current")} />
              <span>{isSaved ? "Saved" : "Save event"}</span>
            </button>
          </div>

          {/* Comments (verified polymorphic support in comment.service.js) */}
          <CommentSection itemId={event._id} />
        </div>
      </article>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete this event?"
        description="This permanently removes the event listing and its banner image."
        confirmLabel="Delete event"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
