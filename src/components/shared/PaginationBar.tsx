import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/Button"

export interface PaginationBarProps {
  page: number
  limit: number
  total: number
  onPageChange: (page: number) => void
  isLoading?: boolean
}

export function PaginationBar({
  page,
  limit,
  total,
  onPageChange,
  isLoading,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit))
  if (total <= limit && page === 1) return null

  const start = total === 0 ? 0 : (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <p className="text-xs text-ink-subtle tabular-nums">
        Showing <span className="font-semibold text-ink">{start}</span>–
        <span className="font-semibold text-ink">{end}</span> of{" "}
        <span className="font-semibold text-ink">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </Button>
        <span className="px-2 text-xs font-medium text-ink-muted tabular-nums">
          {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages || isLoading}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}
