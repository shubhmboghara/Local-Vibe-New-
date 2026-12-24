import { cn } from "@/lib/utils/format"

export interface BrandLogoProps {
  compact?: boolean
  inverted?: boolean
  className?: string
}

export function BrandLogo({ compact = false, inverted = false, className }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={inverted ? "#F7F5F0" : "#193D37"}
        />
        <path
          d="M8.5 16.2L16 9.5l7.5 6.7"
          stroke={inverted ? "#193D37" : "#F7F5F0"}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 15.6V22.5a1 1 0 001 1h8a1 1 0 001-1v-6.9"
          stroke={inverted ? "#193D37" : "#F7F5F0"}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="18.2" r="2" fill="#D47B50" />
      </svg>
      {!compact && (
        <span
          className={cn(
            "text-[17px] font-extrabold tracking-tight leading-none",
            inverted ? "text-ivory" : "text-forest"
          )}
        >
          Local<span className="text-terracotta">-</span>Vibe
        </span>
      )}
    </span>
  )
}
