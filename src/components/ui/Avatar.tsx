import { useState } from "react"
import { cn, getInitials } from "@/lib/utils/format"

const AVATAR_TONES = [
  "bg-[#E3ECE8] text-[#193D37]",
  "bg-[#F3E6DE] text-[#8F4724]",
  "bg-[#E7E8DF] text-[#3E4937]",
  "bg-[#ECE4DA] text-[#5B4631]",
  "bg-[#DEE8E5] text-[#214B44]",
]

function pickTone(seed?: string | null): string {
  if (!seed) return AVATAR_TONES[0]
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}

export interface AvatarProps {
  src?: string | null
  name?: string | null
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  className?: string
}

const sizeClasses: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-7 w-7 text-[11px]",
  sm: "h-9 w-9 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-24 w-24 text-2xl",
}

export function Avatar({ src, name, size = "md", className }: AvatarProps) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(src && !failed)

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full border border-border/80 flex items-center justify-center font-semibold select-none",
        !showImage && pickTone(name),
        sizeClasses[size],
        className
      )}
      aria-label={name || "Neighbor avatar"}
    >
      {showImage ? (
        <img
          src={src!}
          alt={name || "Avatar"}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  )
}
