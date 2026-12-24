import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRight,
  CalendarDays,
  FileText,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  Vote,
} from "lucide-react"
import { adminApi } from "@/lib/api/admin.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Skeleton } from "@/components/ui/Skeleton"
import { ErrorState } from "@/components/shared/FeedbackStates"
import { formatNumber, formatShortDate } from "@/lib/utils/format"

export function AdminDashboardPage() {
  const { demoRole } = useAuth()
  const dashboardQuery = useQuery({
    queryKey: queryKeys.admin.dashboard,
    queryFn: ({ signal }) => adminApi.getDashboard(signal),
  })

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    )
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <ErrorState
        message={
          dashboardQuery.error instanceof Error
            ? dashboardQuery.error.message
            : "Could not load dashboard metrics."
        }
        onRetry={() => dashboardQuery.refetch()}
      />
    )
  }

  const { stats, topNeighborhoods, recentUsers, recentPosts, recentEvents } =
    dashboardQuery.data

  const maxNeighborhoodCount = Math.max(
    1,
    ...topNeighborhoods.map((item) => item.count)
  )

  const statCards = [
    { label: "Total Users", value: stats.totalUsers, icon: Users, tone: "text-forest bg-forest-soft" },
    { label: "Active Users", value: stats.activeUsers, icon: UserCheck, tone: "text-success bg-success-soft" },
    { label: "Verified Emails", value: stats.verifiedUsers, icon: ShieldCheck, tone: "text-forest bg-forest-soft" },
    { label: "Banned Users", value: stats.bannedUsers, icon: UserX, tone: "text-danger bg-danger-soft" },
    { label: "Posts", value: stats.totalPosts, icon: FileText, tone: "text-ink bg-surface-muted" },
    { label: "Events", value: stats.totalEvents, icon: CalendarDays, tone: "text-terracotta bg-terracotta-soft" },
    { label: "Polls", value: stats.totalPolls, icon: Vote, tone: "text-forest bg-forest-soft" },
    { label: "Comments", value: stats.totalComments, icon: MessageSquare, tone: "text-ink bg-surface-muted" },
    { label: "Likes", value: stats.totalLikes, icon: Heart, tone: "text-terracotta bg-terracotta-soft" },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Dashboard Overview</h1>
          <p className="text-sm text-ink-muted">
            {demoRole ? (
              "Sample counts and recent activity from UI Preview Mode."
            ) : (
              <>
                Live counts and recent activity from{" "}
                <code className="text-xs bg-surface-muted px-1.5 py-0.5 rounded">
                  /api/admin/dashboard
                </code>
                .
              </>
            )}
          </p>
        </div>
      </header>

      {/* Metrics grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {statCards.map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-surface p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-subtle">{label}</span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
              {formatNumber(value)}
            </p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top neighborhoods */}
        <section className="lg:col-span-5 rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <MapPin className="h-4 w-4 text-terracotta" />
              Top Neighborhoods
            </h2>
            <span className="text-xs text-ink-subtle">By resident count</span>
          </div>

          {topNeighborhoods.length === 0 ? (
            <p className="text-sm text-ink-subtle py-4">No neighborhood data available.</p>
          ) : (
            <div className="space-y-3">
              {topNeighborhoods.map((item) => {
                const widthPct = Math.round((item.count / maxNeighborhoodCount) * 100)
                return (
                  <div key={`${item._id}-${item.city || ""}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink truncate">
                        {item._id || "Unspecified"}
                        {item.city ? (
                          <span className="font-normal text-ink-subtle"> · {item.city}</span>
                        ) : null}
                      </span>
                      <span className="font-bold text-ink tabular-nums ml-2">{item.count}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-forest"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Recent Users */}
        <section className="lg:col-span-7 rounded-xl border border-border bg-surface overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-sm font-bold text-ink">Recent Signups</h2>
            <Link
              to="/admin/users"
              className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-1"
            >
              Manage users
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                <tr>
                  <th className="px-5 py-2.5">Resident</th>
                  <th className="px-4 py-2.5">Neighborhood</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-surface-subtle/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5 min-w-[160px]">
                        <Avatar src={u.avatar} name={u.name} size="xs" />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate text-xs">{u.name}</p>
                          <p className="text-[11px] text-ink-subtle truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                      {u.neighborhood}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          u.status === "banned"
                            ? "danger"
                            : u.status === "suspended"
                              ? "warning"
                              : "success"
                        }
                      >
                        {u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                      {formatShortDate(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Recent Posts & Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-sm font-bold text-ink">Latest Posts</h2>
            <Link to="/admin/posts" className="text-xs font-semibold text-forest hover:underline">
              Moderate
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentPosts.length === 0 ? (
              <p className="px-5 py-6 text-xs text-ink-subtle">No posts yet.</p>
            ) : (
              recentPosts.map((p) => (
                <div key={p._id} className="px-5 py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">{p.author?.name || "Unknown"}</span>
                    <span className="text-ink-subtle tabular-nums">{formatShortDate(p.createdAt)}</span>
                  </div>
                  <p className="text-xs text-ink-muted line-clamp-2">
                    {p.content || `Media attachment (${p.media?.length ?? 0})`}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-sm font-bold text-ink">Latest Events</h2>
            <Link to="/admin/events" className="text-xs font-semibold text-forest hover:underline">
              Moderate
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentEvents.length === 0 ? (
              <p className="px-5 py-6 text-xs text-ink-subtle">No events yet.</p>
            ) : (
              recentEvents.map((evt) => (
                <div key={evt._id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{evt.title}</p>
                    <p className="text-[11px] text-ink-subtle truncate">
                      {evt.venue} · {evt.category}
                    </p>
                  </div>
                  <span className="text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                    {formatShortDate(evt.date)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
