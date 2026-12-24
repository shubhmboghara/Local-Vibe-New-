import { Link } from "react-router-dom"
import { CalendarDays, Clock, MapPin, Users } from "lucide-react"
import { Badge, type BadgeTone } from "@/components/ui/Badge"
import { Avatar } from "@/components/ui/Avatar"
import { formatEventDateParts } from "@/lib/utils/format"
import type { CommunityEvent, EventCategory } from "@/types/api"

const CATEGORY_TONES: Record<EventCategory, BadgeTone> = {
  Community: "forest",
  Sports: "terracotta",
  Education: "neutral",
  Festival: "warning",
  Charity: "success",
}

export function getCategoryTone(category: EventCategory): BadgeTone {
  return CATEGORY_TONES[category] ?? "neutral"
}

export function EventCard({ event }: { event: CommunityEvent }) {
  const dateParts = formatEventDateParts(event.date)
  const isPast = new Date(event.date).getTime() < Date.now() - 24 * 60 * 60 * 1000

  return (
    <Link
      to={`/app/events/${event._id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-card)] hover:border-forest/35 transition-colors"
    >
      {/* Banner or typographic date header */}
      <div className="relative h-44 w-full overflow-hidden bg-surface-muted border-b border-border/60">
        {event.banner ? (
          <img
            src={event.banner}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-forest to-[#285A50] p-5 text-ivory">
            <CalendarDays className="h-6 w-6 opacity-65" />
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-ivory/70">
                {event.category}
              </p>
              <p className="mt-1 text-lg font-bold leading-tight line-clamp-2">
                {event.title}
              </p>
            </div>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-col items-center justify-center rounded-lg bg-surface px-2.5 py-1.5 shadow-sm border border-border/80 min-w-[46px]">
          <span className="text-[10px] font-bold tracking-wider text-terracotta leading-none">
            {dateParts.month}
          </span>
          <span className="text-base font-extrabold text-ink leading-tight tabular-nums">
            {dateParts.day}
          </span>
        </div>

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {isPast && <Badge tone="neutral" className="bg-surface/95 shadow-xs">Past</Badge>}
          <Badge tone={getCategoryTone(event.category)} className="bg-surface/95 shadow-xs">
            {event.category}
          </Badge>
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-base font-bold text-ink group-hover:text-forest transition-colors line-clamp-2 leading-snug">
          {event.title}
        </h3>

        <p className="mt-1.5 text-sm text-ink-muted line-clamp-2 leading-relaxed">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-terracotta" />
            <span className="tabular-nums">
              {dateParts.weekday}, {event.startTime} – {event.endTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-forest" />
            <span className="truncate">
              {[event.venue, event.location].filter(Boolean).join(" · ")}
            </span>
          </div>
          {typeof event.maxParticipants === "number" && event.maxParticipants > 0 && (
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span className="tabular-nums">
                Listed capacity: {event.maxParticipants}
              </span>
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 flex items-center gap-2 border-t border-border/70">
          <Avatar src={event.author?.avatar} name={event.author?.name} size="xs" />
          <span className="text-xs font-medium text-ink-muted truncate">
            {event.organizer || event.author?.name || "Community organizer"}
          </span>
        </div>
      </div>
    </Link>
  )
}
