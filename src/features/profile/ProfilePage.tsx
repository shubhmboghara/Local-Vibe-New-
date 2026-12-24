import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Calendar,
  CalendarDays,
  FileText,
  MapPin,
  Settings,
  UserCheck,
  UserPlus,
  Vote,
} from "lucide-react"
import { toast } from "sonner"
import { usersApi } from "@/lib/api/users.api"
import { postsApi } from "@/lib/api/posts.api"
import { eventsApi } from "@/lib/api/events.api"
import { pollsApi } from "@/lib/api/polls.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { PostCard } from "@/features/posts/PostCard"
import { EventCard } from "@/features/events/EventCard"
import { PollCard } from "@/features/polls/PollCard"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { PostSkeleton, Skeleton } from "@/components/ui/Skeleton"
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates"
import { cn, formatShortDate } from "@/lib/utils/format"

export function ProfilePage() {
  const { userId: paramUserId } = useParams()
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()

  const isOwnProfile = !paramUserId || paramUserId === currentUser?._id
  const targetUserId = isOwnProfile ? currentUser?._id || "" : paramUserId

  const [activeTab, setActiveTab] = useState<"posts" | "events" | "polls">("posts")
  const [followListModal, setFollowListModal] = useState<"followers" | "following" | null>(null)

  const profileQuery = useQuery({
    queryKey: isOwnProfile
      ? queryKeys.users.myProfile
      : queryKeys.users.profile(targetUserId),
    queryFn: ({ signal }) =>
      isOwnProfile
        ? usersApi.getMyProfile(signal)
        : usersApi.getUserProfile(targetUserId, signal),
    enabled: Boolean(targetUserId),
  })

  const countsQuery = useQuery({
    queryKey: queryKeys.users.followCounts(targetUserId),
    queryFn: ({ signal }) => usersApi.getFollowCounts(targetUserId, signal),
    enabled: Boolean(targetUserId),
  })

  // Backend has no dedicated GET /follow/status/:id route, so derive from my following list.
  const myFollowingQuery = useQuery({
    queryKey: queryKeys.users.myFollowingSet(currentUser?._id || ""),
    queryFn: ({ signal }) => usersApi.getFollowing(currentUser!._id, 1, 200, signal),
    enabled: Boolean(currentUser?._id && !isOwnProfile),
  })

  const isFollowing = Boolean(
    !isOwnProfile &&
      myFollowingQuery.data?.following?.some((u) => u && u._id === targetUserId)
  )

  const followMutation = useMutation({
    mutationFn: () =>
      isFollowing
        ? usersApi.unfollowUser(targetUserId)
        : usersApi.followUser(targetUserId),
    onSuccess: () => {
      toast.success(isFollowing ? "Unfollowed neighbor." : "Now following neighbor.")
      queryClient.invalidateQueries({ queryKey: queryKeys.users.followCounts(targetUserId) })
      if (currentUser?._id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.users.myFollowingSet(currentUser._id),
        })
        queryClient.invalidateQueries({
          queryKey: queryKeys.users.followCounts(currentUser._id),
        })
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.users.followers(targetUserId) })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not update follow status.")
    },
  })

  const postsQuery = useQuery({
    queryKey: isOwnProfile ? queryKeys.posts.myPosts : queryKeys.posts.userPosts(targetUserId),
    queryFn: ({ signal }) =>
      isOwnProfile
        ? postsApi.getMyPosts(1, 30, signal)
        : postsApi.getUserPosts(targetUserId, 1, 30, signal),
    enabled: Boolean(targetUserId) && activeTab === "posts",
  })

  const eventsQuery = useQuery({
    queryKey: isOwnProfile ? queryKeys.events.myEvents : queryKeys.events.userEvents(targetUserId),
    queryFn: ({ signal }) =>
      isOwnProfile
        ? eventsApi.getMyEvents(1, 30, signal)
        : eventsApi.getUserEvents(targetUserId, 1, 30, signal),
    enabled: Boolean(targetUserId) && activeTab === "events",
  })

  const pollsQuery = useQuery({
    queryKey: isOwnProfile ? queryKeys.polls.myPolls : queryKeys.polls.userPolls(targetUserId),
    queryFn: ({ signal }) =>
      isOwnProfile
        ? pollsApi.getMyPolls(1, 30, signal)
        : pollsApi.getUserPolls(targetUserId, 1, 30, signal),
    enabled: Boolean(targetUserId) && activeTab === "polls",
  })

  const followersListQuery = useQuery({
    queryKey: queryKeys.users.followers(targetUserId),
    queryFn: ({ signal }) => usersApi.getFollowers(targetUserId, 1, 50, signal),
    enabled: Boolean(targetUserId) && followListModal === "followers",
  })

  const followingListQuery = useQuery({
    queryKey: queryKeys.users.following(targetUserId),
    queryFn: ({ signal }) => usersApi.getFollowing(targetUserId, 1, 50, signal),
    enabled: Boolean(targetUserId) && followListModal === "following",
  })

  if (profileQuery.isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <Skeleton className="h-52 w-full rounded-2xl" />
        <PostSkeleton />
      </div>
    )
  }

  if (profileQuery.isError || !profileQuery.data?.user) {
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorState
          message={
            profileQuery.error instanceof Error
              ? profileQuery.error.message
              : "Profile not found."
          }
          onRetry={() => profileQuery.refetch()}
        />
      </div>
    )
  }

  const profile = profileQuery.data.user
  const followerCount = countsQuery.data?.followerCount ?? 0
  const followingCount = countsQuery.data?.followingCount ?? 0

  const modalUsers =
    followListModal === "followers"
      ? followersListQuery.data?.followers ?? []
      : followingListQuery.data?.following ?? []
  const modalLoading =
    followListModal === "followers"
      ? followersListQuery.isLoading
      : followingListQuery.isLoading

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Profile Card */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
        {/* Cover Banner */}
        <div className="h-36 sm:h-48 w-full overflow-hidden bg-gradient-to-br from-forest to-[#2B6257] relative">
          {profile.banner && (
            <img
              src={profile.banner}
              alt={`${profile.name}'s cover banner`}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-12 mb-4">
            <Avatar
              src={profile.avatar}
              name={profile.name}
              size="xl"
              className="border-4 border-surface shadow-sm"
            />

            <div className="flex items-center gap-2">
              {isOwnProfile ? (
                <Link to="/app/settings">
                  <Button variant="outline" size="sm">
                    <Settings className="h-3.5 w-3.5" />
                    Edit profile &amp; settings
                  </Button>
                </Link>
              ) : (
                <Button
                  variant={isFollowing ? "outline" : "primary"}
                  size="sm"
                  isLoading={followMutation.isPending}
                  onClick={() => followMutation.mutate()}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      Follow
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{profile.name}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-terracotta" />
                {[profile.neighborhood, profile.city, profile.state].filter(Boolean).join(", ")}
              </span>
              {profile.createdAt && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined {formatShortDate(profile.createdAt)}
                </span>
              )}
            </div>

            {profile.bio && (
              <p className="text-sm text-ink-muted leading-relaxed pt-1">{profile.bio}</p>
            )}

            <div className="flex items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => setFollowListModal("followers")}
                className="text-sm hover:underline"
              >
                <strong className="font-bold text-ink tabular-nums">{followerCount}</strong>{" "}
                <span className="text-ink-muted">followers</span>
              </button>
              <button
                type="button"
                onClick={() => setFollowListModal("following")}
                className="text-sm hover:underline"
              >
                <strong className="font-bold text-ink tabular-nums">{followingCount}</strong>{" "}
                <span className="text-ink-muted">following</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Content Tabs */}
      <div className="flex items-center gap-1 border-b border-border" role="tablist">
        {(
          [
            { id: "posts", label: "Posts", icon: FileText },
            { id: "events", label: "Events", icon: CalendarDays },
            { id: "polls", label: "Polls", icon: Vote },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={cn(
              "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors -mb-px",
              activeTab === id
                ? "border-forest text-forest"
                : "border-transparent text-ink-muted hover:text-ink"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "posts" && (
        <div className="space-y-4">
          {postsQuery.isLoading ? (
            <PostSkeleton />
          ) : postsQuery.isError ? (
            <ErrorState message="Could not load posts." onRetry={() => postsQuery.refetch()} />
          ) : (postsQuery.data?.posts ?? []).length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No posts yet"
              description={
                isOwnProfile
                  ? "Share your first update with your neighbors."
                  : `${profile.name} hasn't shared any posts yet.`
              }
            />
          ) : (
            (postsQuery.data?.posts ?? []).map((post) => (
              <PostCard
                key={post._id}
                post={{
                  ...post,
                  author: post.author?.neighborhood
                    ? post.author
                    : { ...post.author, neighborhood: profile.neighborhood, city: profile.city },
                }}
              />
            ))
          )}
        </div>
      )}

      {activeTab === "events" && (
        <div>
          {eventsQuery.isLoading ? (
            <Skeleton className="h-52 w-full rounded-xl" />
          ) : eventsQuery.isError ? (
            <ErrorState message="Could not load events." onRetry={() => eventsQuery.refetch()} />
          ) : (eventsQuery.data?.events ?? []).length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" />}
              title="No events yet"
              description={
                isOwnProfile
                  ? "You haven't organized any community events yet."
                  : `${profile.name} hasn't posted any events yet.`
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(eventsQuery.data?.events ?? []).map((evt) => (
                <EventCard key={evt._id} event={evt} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "polls" && (
        <div className="space-y-4">
          {pollsQuery.isLoading ? (
            <PostSkeleton />
          ) : pollsQuery.isError ? (
            <ErrorState message="Could not load polls." onRetry={() => pollsQuery.refetch()} />
          ) : (pollsQuery.data?.polls ?? []).length === 0 ? (
            <EmptyState
              icon={<Vote className="h-5 w-5" />}
              title="No polls yet"
              description={
                isOwnProfile
                  ? "You haven't created any polls yet."
                  : `${profile.name} hasn't created any polls yet.`
              }
            />
          ) : (
            (pollsQuery.data?.polls ?? []).map((poll) => (
              <PollCard key={poll._id} poll={poll} />
            ))
          )}
        </div>
      )}

      {/* Followers / Following Modal */}
      <Modal
        open={followListModal !== null}
        onClose={() => setFollowListModal(null)}
        title={followListModal === "followers" ? "Followers" : "Following"}
        size="sm"
      >
        {modalLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : modalUsers.filter(Boolean).length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-subtle">
            {followListModal === "followers"
              ? "No followers yet."
              : "Not following anyone yet."}
          </p>
        ) : (
          <div className="divide-y divide-border">
            {modalUsers.filter(Boolean).map((member) => (
              <Link
                key={member._id}
                to={`/app/profile/${member._id}`}
                onClick={() => setFollowListModal(null)}
                className="flex items-center gap-3 py-3 hover:bg-surface-subtle/60 px-2 -mx-2 rounded-lg transition-colors"
              >
                <Avatar src={member.avatar} name={member.name} size="sm" />
                <span className="text-sm font-semibold text-ink truncate">{member.name}</span>
              </Link>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
