import { Link, useNavigate } from "react-router-dom"
import { ArrowRight, CalendarDays, Eye, MapPin, MessageSquareText, Vote } from "lucide-react"
import { toast } from "sonner"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { Button } from "@/components/ui/Button"
import { useAuth } from "@/app/providers/AuthProvider"
import { isDemoPreviewEnabled } from "@/lib/demo/demoState"
import landingNeighborhood from "@/assets/landing-neighborhood.jpg"
import communityGathering from "@/assets/community-gathering.jpg"

const FEATURES = [
  {
    icon: MessageSquareText,
    title: "Neighborhood Feed",
    description:
      "Share updates, photos, and short videos with people living in your exact neighborhood — never drowned out by global feeds.",
  },
  {
    icon: CalendarDays,
    title: "Local Events",
    description:
      "Post and discover gatherings across Community, Sports, Education, Festival, and Charity with clear schedules and venue details.",
  },
  {
    icon: Vote,
    title: "Community Polls",
    description:
      "Weigh in on local decisions with single or multiple-choice voting, configurable durations, and transparent vote counts.",
  },
]

export function WelcomePage() {
  const { isAuthenticated, enterDemoMode } = useAuth()
  const navigate = useNavigate()
  const demoEnabled = isDemoPreviewEnabled()

  const handleOpenPreview = async () => {
    await enterDemoMode("user")
    toast.info("Opened Local-Vibe in UI Preview Mode (sample data).")
    navigate("/app/feed")
  }

  return (
    <div className="min-h-dvh bg-ivory text-ink flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="inline-flex">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/app/feed">
                <Button size="sm">
                  Open feed
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Join neighborhood</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-16 sm:pt-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-terracotta-soft px-2.5 py-1 text-xs font-semibold text-[#9B502B]">
                <MapPin className="h-3.5 w-3.5 text-terracotta" />
                Scoped to your neighborhood
              </div>

              <h1 className="text-4xl sm:text-[50px] font-extrabold tracking-[-0.03em] leading-[1.08] text-forest">
                Good neighbors make a better street.
              </h1>

              <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
                Local-Vibe is a quiet, practical community space built for people sharing the same neighborhood. Post local updates, organize weekend events, and decide things together with simple polls.
              </p>

              <div className="space-y-3 pt-1">
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link to={isAuthenticated ? "/app/feed" : "/register"}>
                    <Button size="lg" className="w-full sm:w-auto px-6">
                      {isAuthenticated ? "Go to your neighborhood" : "Create your account"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  {!isAuthenticated && (
                    <Link to="/login">
                      <Button variant="outline" size="lg" className="w-full sm:w-auto px-6">
                        I already have an account
                      </Button>
                    </Link>
                  )}
                </div>
                {!isAuthenticated && demoEnabled && (
                  <button
                    type="button"
                    onClick={handleOpenPreview}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-forest-hover hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5 text-terracotta" />
                    Preview the app UI with sample data (demo mode)
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-[var(--shadow-card)]">
                <img
                  src={landingNeighborhood}
                  alt="Neighbors walking along a quiet leafy residential street"
                  className="aspect-[3/2] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars */}
        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Everything a local community actually needs
              </h2>
              <p className="text-sm sm:text-base text-ink-muted">
                Designed around genuine neighborhood participation, not endless global feeds.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-xl border border-border bg-ivory/70 p-6 space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-soft text-forest">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-ink">{title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Editorial Gathering Split */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-2xl border border-border bg-surface p-5 sm:p-8">
            <div className="lg:col-span-7 overflow-hidden rounded-xl border border-border">
              <img
                src={communityGathering}
                alt="Outdoor neighborhood gathering under leafy trees"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">
                Built on real proximity
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
                Your state, city, and neighborhood set the room.
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                When you register and verify your email via OTP, Local-Vibe pairs your account with neighbors who entered the same neighborhood. Search residents, follow people you recognize, save helpful posts, and keep everything organized in one place.
              </p>
              <div className="pt-2">
                <Link to={isAuthenticated ? "/app/events" : "/register"}>
                  <Button variant="primary">
                    {isAuthenticated ? "Browse local events" : "Get started"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-ivory">
        <div className="mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 max-w-6xl px-5 sm:px-8 py-7">
          <BrandLogo />
          <p className="text-xs text-ink-subtle">
            Local-Vibe · Neighborhood social community platform
          </p>
          <div className="flex items-center gap-4 text-xs font-medium text-ink-muted">
            <Link to="/login" className="hover:text-forest">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-forest">
              Register
            </Link>
            <Link to="/forgot-password" className="hover:text-forest">
              Reset password
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
