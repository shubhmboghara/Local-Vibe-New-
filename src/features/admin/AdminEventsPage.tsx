import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { adminApi } from "@/lib/api/admin.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useDebounce } from "@/hooks/useDebounce"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/FormControls"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import { TableRowsSkeleton } from "@/components/ui/Skeleton"
import { ErrorState } from "@/components/shared/FeedbackStates"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { formatShortDate } from "@/lib/utils/format"
import { EVENT_CATEGORIES, type CommunityEvent, type EventCategory } from "@/types/api"

const PAGE_SIZE = 10

export function AdminEventsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<EventCategory | "all">("all")
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<CommunityEvent | null>(null)
  const debouncedSearch = useDebounce(search.trim(), 300)

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(category !== "all" ? { category } : {}),
  }

  const eventsQuery = useQuery({
    queryKey: queryKeys.admin.events(params),
    queryFn: ({ signal }) => adminApi.getEvents(params, signal),
  })

  const deleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminApi.deleteEvent(id, reason),
    onSuccess: () => {
      setTarget(null)
      toast.success("Event removed.")
      queryClient.invalidateQueries({ queryKey: ["admin", "events"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not delete event."),
  })

  const events = eventsQuery.data?.events ?? []
  const total = eventsQuery.data?.pagination.total ?? 0

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Events Moderation</h1>
        <p className="text-sm text-ink-muted">
          Search and filter community events by category and remove policy-violating listings.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-4 max-w-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search title, venue, organizer…"
            className="pl-9"
          />
        </div>
        <Select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as EventCategory | "all")
            setPage(1)
          }}
        >
          <option value="all">All categories</option>
          {EVENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </Select>
      </div>

      {eventsQuery.isError ? (
        <ErrorState
          message={eventsQuery.error instanceof Error ? eventsQuery.error.message : "Failed to load events."}
          onRetry={() => eventsQuery.refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-ink-subtle border-b border-border">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Organizer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {eventsQuery.isLoading ? (
                  <TableRowsSkeleton rows={6} cols={6} />
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-subtle">
                      No events found.
                    </td>
                  </tr>
                ) : (
                  events.map((evt) => (
                    <tr key={evt._id} className="hover:bg-surface-subtle/40">
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-xs font-semibold text-ink truncate">{evt.title}</p>
                        <p className="text-[11px] text-ink-subtle truncate">{evt.author?.neighborhood}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="forest">{evt.category}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted truncate max-w-[180px]">
                        {evt.venue}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                        {evt.organizer || evt.author?.name || "Unknown"}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                        {formatShortDate(evt.date)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-danger-soft"
                          onClick={() => setTarget(evt)}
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
              isLoading={eventsQuery.isFetching}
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
        title="Remove this event?"
        description="Deletes the event and cascades to its comments. The organizer will receive a moderation notice if email is configured."
        confirmLabel="Remove event"
        withReason
        reasonLabel="Removal reason (sent to author)"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
