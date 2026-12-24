import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { BrandLogo } from "@/components/shared/BrandLogo"
import neighborhoodLane from "@/assets/neighborhood-lane.webp"

interface AuthShellProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="min-h-dvh bg-ivory grid grid-cols-1 lg:grid-cols-12">
      {/* Left illustrated neighborhood panel */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-forest-deep">
        <img
          src={neighborhoodLane}
          alt="Illustrated sunlit Indian neighborhood lane with neighbors chatting, cyclist, and bougainvillea"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#132F2A]/75 via-[#132F2A]/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#132F2A]/90 via-[#132F2A]/45 to-transparent" />

        <div className="relative z-10 flex flex-col justify-between p-9 text-ivory w-full">
          <Link to="/" className="inline-flex w-fit">
            <BrandLogo inverted />
          </Link>

          <div className="rounded-xl border border-white/15 bg-[#132F2A]/72 backdrop-blur-sm p-5 space-y-2 max-w-sm">
            <p className="text-xl font-bold tracking-tight leading-snug text-ivory">
              A calmer home for the streets, events, and neighbors around you.
            </p>
            <p className="text-xs text-ivory/85 leading-relaxed">
              Your feed, local events, and polls stay scoped to your neighborhood — no global noise, no algorithm-chasing clutter.
            </p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md space-y-7">
          <div className="lg:hidden">
            <Link to="/" className="inline-flex">
              <BrandLogo />
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
              {title}
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">{subtitle}</p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)]">
            {children}
          </div>

          {footer && <div className="text-center text-sm text-ink-muted">{footer}</div>}
        </div>
      </div>
    </div>
  )
}
