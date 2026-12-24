import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils/format"

export type BadgeTone =
  | "neutral"
  | "forest"
  | "terracotta"
  | "success"
  | "warning"
  | "danger"

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-muted",
  forest: "bg-forest-soft text-forest",
  terracotta: "bg-terracotta-soft text-[#9B502B]",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  )
}
