import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, Eye, MoreHorizontal, Search, Shield, Trash2, UserCheck, UserX } from "lucide-react"
import { toast } from "sonner"
import { adminApi } from "@/lib/api/admin.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useDebounce } from "@/hooks/useDebounce"
import { useAuth } from "@/app/providers/AuthProvider"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { DropdownMenu } from "@/components/ui/DropdownMenu"
import { Input, Select } from "@/components/ui/FormControls"
import { Modal } from "@/components/ui/Modal"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { TableRowsSkeleton } from "@/components/ui/Skeleton"
import { ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { formatShortDate } from "@/lib/utils/format"
import type { User, UserRole, UserStatus } from "@/types/api"

const PAGE_SIZE = 10

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [role, setRole] = useState<UserRole | "all">("all")
  const [status, setStatus] = useState<UserStatus | "all">("all")
  const [neighborhood, setNeighborhood] = useState("")
  const [page, setPage] = useState(1)

  const [detailUserId, setDetailUserId] = useState<string | null>(null)
  const [statusTarget, setStatusTarget] = useState<{
    user: User
    nextStatus: UserStatus
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)

  const debouncedSearch = useDebounce(search.trim(), 300)
  const debouncedNeighborhood = useDebounce(neighborhood.trim(), 300)

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(role !== "all" ? { role } : {}),
    ...(status !== "all" ? { status } : {}),
    ...(debouncedNeighborhood ? { neighborhood: debouncedNeighborhood } : {}),
  }

  const usersQuery = useQuery({
    queryKey: queryKeys.admin.users(params),
    queryFn: ({ signal }) => adminApi.getUsers(params, signal),
  })

  const detailQuery = useQuery({
    queryKey: queryKeys.admin.userDetail(detailUserId || ""),
    queryFn: ({ signal }) => adminApi.getUserDetail(detailUserId!, signal),
    enabled: Boolean(detailUserId),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "users"] })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard })
    if (detailUserId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.userDetail(detailUserId) })
    }
  }

  const roleMutation = useMutation({
    mutationFn: ({ userId, nextRole }: { userId: string; nextRole: UserRole }) =>
      adminApi.updateUserRole(userId, nextRole),
    onSuccess: () => {
      toast.success("User role updated.")
      invalidate()
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not update role."),
  })

  const statusMutation = useMutation({
    mutationFn: ({
      userId,
      nextStatus,
      reason,
    }: {
      userId: string
      nextStatus: UserStatus
      reason?: string
    }) => adminApi.updateUserStatus(userId, nextStatus, reason),
    onSuccess: () => {
      setStatusTarget(null)
      toast.success("User status updated.")
      invalidate()
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not update status."),
  })

  const verifyMutation = useMutation({
    mutationFn: (userId: string) => adminApi.verifyUserEmail(userId),
    onSuccess: () => {
      toast.success("Email marked as verified.")
      invalidate()
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not verify email."),
  })

  const deleteMutation = useMutation({
    mutationFn: (userId: string) => adminApi.deleteUser(userId, true),
    onSuccess: () => {
      setDeleteTarget(null)
      toast.success("User and associated records deleted.")
      invalidate()
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete user."),
  })

  const users = usersQuery.data?.users ?? []
  const total = usersQuery.data?.pagination.total ?? 0

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">User Management</h1>
        <p className="text-sm text-ink-muted">
          Filter residents, inspect activity counts, manage roles, verify emails, and moderate account status.
        </p>
      </header>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search name, email, city…"
            className="pl-9"
          />
        </div>

        <Input
          value={neighborhood}
          onChange={(e) => {
            setNeighborhood(e.target.value)
            setPage(1)
          }}
          placeholder="Exact neighborhood filter"
        />

        <Select
          value={role}
          onChange={(e) => {
            setRole(e.target.value as UserRole | "all")
            setPage(1)
          }}
          aria-label="Filter by role"
        >
          <option value="all">All roles</option>
          <option value="user">Resident</option>
          <option value="admin">Admin</option>
        </Select>

        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as UserStatus | "all")
            setPage(1)
          }}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </Select>
      </div>

      {/* Table */}
      {usersQuery.isError ? (
        <ErrorState
          message={
            usersQuery.error instanceof Error
              ? usersQuery.error.message
              : "Failed to load users."
          }
          onRetry={() => usersQuery.refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-ink-subtle border-b border-border">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {usersQuery.isLoading ? (
                  <TableRowsSkeleton rows={6} cols={7} />
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-subtle">
                      No users match the selected filters.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = currentUser?._id === u._id
                    return (
                    <tr key={u._id} className="hover:bg-surface-subtle/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <Avatar src={u.avatar} name={u.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-ink truncate">
                              {u.name}
                              {isSelf && (
                                <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-forest">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-ink-subtle truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                        {[u.neighborhood, u.city].filter(Boolean).join(", ")}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.role === "admin" ? "terracotta" : "neutral"}>
                          {u.role}
                        </Badge>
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
                      <td className="px-4 py-3">
                        <Badge tone={u.isEmailVerified ? "success" : "warning"}>
                          {u.isEmailVerified ? "Verified" : "Unverified"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                        {formatShortDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DropdownMenu
                          trigger={
                            <button
                              type="button"
                              aria-label={`Manage ${u.name}`}
                              className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-muted hover:text-ink"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          }
                          items={[
                            {
                              label: "View details",
                              icon: <Eye className="h-4 w-4" />,
                              onClick: () => setDetailUserId(u._id),
                            },
                            {
                              label: u.role === "admin" ? "Demote to user" : "Promote to admin",
                              icon: <Shield className="h-4 w-4" />,
                              disabled: isSelf,
                              onClick: () =>
                                roleMutation.mutate({
                                  userId: u._id,
                                  nextRole: u.role === "admin" ? "user" : "admin",
                                }),
                            },
                            ...(!u.isEmailVerified
                              ? [
                                  {
                                    label: "Mark email verified",
                                    icon: <CheckCircle2 className="h-4 w-4" />,
                                    onClick: () => verifyMutation.mutate(u._id),
                                  },
                                ]
                              : []),
                            ...(u.status !== "active"
                              ? [
                                  {
                                    label: "Restore active status",
                                    icon: <UserCheck className="h-4 w-4" />,
                                    disabled: isSelf,
                                    onClick: () =>
                                      setStatusTarget({ user: u, nextStatus: "active" }),
                                  },
                                ]
                              : [
                                  {
                                    label: "Suspend account",
                                    icon: <UserX className="h-4 w-4" />,
                                    disabled: isSelf,
                                    onClick: () =>
                                      setStatusTarget({ user: u, nextStatus: "suspended" }),
                                  },
                                  {
                                    label: "Ban account",
                                    icon: <UserX className="h-4 w-4" />,
                                    danger: true,
                                    disabled: isSelf,
                                    onClick: () =>
                                      setStatusTarget({ user: u, nextStatus: "banned" }),
                                  },
                                ]),
                            {
                              label: "Delete user & data",
                              icon: <Trash2 className="h-4 w-4" />,
                              danger: true,
                              disabled: isSelf,
                              onClick: () => setDeleteTarget(u),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  )})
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
              isLoading={usersQuery.isFetching}
            />
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      <Modal
        open={Boolean(detailUserId)}
        onClose={() => setDetailUserId(null)}
        title="Resident details"
        size="md"
      >
        {detailQuery.isLoading ? (
          <p className="py-6 text-sm text-ink-subtle">Loading user record…</p>
        ) : detailQuery.isError || !detailQuery.data ? (
          <p className="py-6 text-sm text-danger">Could not load user details.</p>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <Avatar
                src={detailQuery.data.user.avatar}
                name={detailQuery.data.user.name}
                size="lg"
              />
              <div className="min-w-0">
                <h3 className="text-base font-bold text-ink">{detailQuery.data.user.name}</h3>
                <p className="text-xs text-ink-subtle">{detailQuery.data.user.email}</p>
                <p className="text-xs text-ink-muted mt-1">
                  {[
                    detailQuery.data.user.neighborhood,
                    detailQuery.data.user.city,
                    detailQuery.data.user.state,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5 text-center">
              {(
                [
                  ["Posts", detailQuery.data.counts.posts],
                  ["Events", detailQuery.data.counts.events],
                  ["Polls", detailQuery.data.counts.polls],
                  ["Comments", detailQuery.data.counts.comments],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="rounded-lg border border-border bg-ivory/70 p-2.5">
                  <p className="text-lg font-bold text-ink tabular-nums">{val}</p>
                  <p className="text-[11px] text-ink-subtle">{label}</p>
                </div>
              ))}
            </div>

            {detailQuery.data.user.bannedReason && (
              <div className="rounded-lg border border-danger/25 bg-danger-soft p-3 text-xs text-danger">
                <strong>Moderation note:</strong> {detailQuery.data.user.bannedReason}
              </div>
            )}

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-ink-subtle">Role</dt>
                <dd className="font-semibold text-ink capitalize mt-0.5">{detailQuery.data.user.role}</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Status</dt>
                <dd className="font-semibold text-ink capitalize mt-0.5">{detailQuery.data.user.status}</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Email verified</dt>
                <dd className="font-semibold text-ink mt-0.5">
                  {detailQuery.data.user.isEmailVerified ? "Yes" : "No"}
                </dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Phone</dt>
                <dd className="font-semibold text-ink mt-0.5 tabular-nums">
                  {detailQuery.data.user.phoneNumber || "—"}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      {/* Status Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={(reason) => {
          if (!statusTarget) return
          statusMutation.mutate({
            userId: statusTarget.user._id,
            nextStatus: statusTarget.nextStatus,
            reason,
          })
        }}
        title={
          statusTarget?.nextStatus === "active"
            ? `Restore ${statusTarget.user.name}?`
            : `${statusTarget?.nextStatus === "banned" ? "Ban" : "Suspend"} ${statusTarget?.user.name}?`
        }
        description={
          statusTarget?.nextStatus === "active"
            ? "This restores the user's active account status and clears any stored moderation reason."
            : statusTarget?.nextStatus === "banned"
              ? "Banned users are blocked by backend VerifyJwt middleware."
              : "Suspends the user's account status. Note: current backend VerifyJwt enforces 'banned' status automatically."
        }
        confirmLabel={
          statusTarget?.nextStatus === "active"
            ? "Restore active"
            : statusTarget?.nextStatus === "banned"
              ? "Ban user"
              : "Suspend user"
        }
        variant={statusTarget?.nextStatus === "active" ? "primary" : "danger"}
        withReason={statusTarget?.nextStatus !== "active"}
        reasonLabel="Moderation reason"
        isLoading={statusMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget._id)
        }}
        title={`Delete ${deleteTarget?.name}?`}
        description="This permanently deletes the user account along with their posts, events, polls, comments, likes, and bookmarks (cascade=true)."
        confirmLabel="Delete permanently"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
