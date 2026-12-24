import { useState } from "react"
import { NavLink, Outlet, useNavigate } from "react-router-dom"
import {
  Bookmark,
  CalendarDays,
  Compass,
  Home,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Settings,
  Shield,
  User,
  Vote,
  X,
} from "lucide-react"
import { useAuth } from "@/app/providers/AuthProvider"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { DemoBanner } from "@/components/shared/DemoBanner"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { DropdownMenu } from "@/components/ui/DropdownMenu"
import { Modal } from "@/components/ui/Modal"
import { cn } from "@/lib/utils/format"
import { toast } from "sonner"

const PRIMARY_NAV = [
  { to: "/app/feed", label: "Home", icon: Home },
  { to: "/app/explore", label: "Explore", icon: Compass },
  { to: "/app/events", label: "Events", icon: CalendarDays },
  { to: "/app/polls", label: "Polls", icon: Vote },
  { to: "/app/saved", label: "Saved", icon: Bookmark },
]

export function CommunityLayout() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    toast.success("Signed out safely.")
    navigate("/", { replace: true })
  }

  const handleCreateChoice = (target: string) => {
    setCreateOpen(false)
    navigate(target)
  }

  return (
    <div className="min-h-dvh bg-ivory text-ink flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[252px] xl:w-[264px] shrink-0 flex-col justify-between border-r border-border bg-ivory sticky top-0 h-dvh px-4 py-5">
        <div className="space-y-6">
          <div className="px-2">
            <NavLink to="/app/feed" className="inline-flex">
              <BrandLogo />
            </NavLink>
            {user?.neighborhood && (
              <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-surface-muted/80 px-2.5 py-1.5 text-xs font-medium text-ink-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta" />
                <span className="truncate">{user.neighborhood}</span>
              </div>
            )}
          </div>

          <nav aria-label="Main navigation" className="space-y-1">
            {PRIMARY_NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-forest-soft text-forest font-semibold"
                      : "text-ink-muted hover:bg-surface-muted/70 hover:text-ink"
                  )
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}

            <div className="my-3 border-t border-border/80" />

            <NavLink
              to="/app/profile"
              end
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-forest-soft text-forest font-semibold"
                    : "text-ink-muted hover:bg-surface-muted/70 hover:text-ink"
                )
              }
            >
              <User className="h-[18px] w-[18px] shrink-0" />
              <span>Profile</span>
            </NavLink>

            <NavLink
              to="/app/settings"
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-forest-soft text-forest font-semibold"
                    : "text-ink-muted hover:bg-surface-muted/70 hover:text-ink"
                )
              }
            >
              <Settings className="h-[18px] w-[18px] shrink-0" />
              <span>Settings</span>
            </NavLink>

            {isAdmin && (
              <NavLink
                to="/admin"
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-terracotta hover:bg-terracotta-soft transition-colors"
              >
                <Shield className="h-[18px] w-[18px] shrink-0" />
                <span>Admin Console</span>
              </NavLink>
            )}
          </nav>

          <Button
            variant="primary"
            size="lg"
            className="w-full justify-center"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Create
          </Button>
        </div>

        {/* User Footer */}
        <div className="pt-4 border-t border-border/80">
          <DropdownMenu
            align="left"
            className="w-full"
            trigger={
              <div className="flex w-full items-center gap-2.5 rounded-lg p-2 hover:bg-surface-muted/80 transition-colors text-left">
                <Avatar src={user?.avatar} name={user?.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                  <p className="truncate text-xs text-ink-subtle">
                    {user?.city || user?.neighborhood}
                  </p>
                </div>
              </div>
            }
            items={[
              {
                label: "View profile",
                icon: <User className="h-4 w-4" />,
                onClick: () => navigate("/app/profile"),
              },
              {
                label: "Settings",
                icon: <Settings className="h-4 w-4" />,
                onClick: () => navigate("/app/settings"),
              },
              {
                label: "Sign out",
                icon: <LogOut className="h-4 w-4" />,
                danger: true,
                onClick: handleLogout,
              },
            ]}
          />
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-border bg-ivory/95 backdrop-blur-sm px-4 py-3 safe-top">
        <NavLink to="/app/feed" className="inline-flex items-center gap-2">
          <BrandLogo compact />
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight text-forest leading-none">
              Local<span className="text-terracotta">-</span>Vibe
            </p>
            {user?.neighborhood && (
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-ink-subtle truncate max-w-[160px]">
                <MapPin className="h-3 w-3 text-terracotta shrink-0" />
                <span className="truncate">{user.neighborhood}</span>
              </p>
            )}
          </div>
        </NavLink>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/app/saved")}
            aria-label="Saved items"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted transition-colors"
          >
            <Bookmark className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-12">
        <DemoBanner />
        <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-surface/95 backdrop-blur-sm px-2 pt-1.5 safe-bottom"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          <NavLink
            to="/app/feed"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors",
                isActive ? "text-forest font-semibold" : "text-ink-subtle"
              )
            }
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </NavLink>

          <NavLink
            to="/app/explore"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors",
                isActive ? "text-forest font-semibold" : "text-ink-subtle"
              )
            }
          >
            <Compass className="h-5 w-5" />
            <span>Explore</span>
          </NavLink>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Create new post, event, or poll"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-ivory hover:bg-forest-hover active:scale-95 transition-all shadow-sm"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <NavLink
            to="/app/events"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors",
                isActive ? "text-forest font-semibold" : "text-ink-subtle"
              )
            }
          >
            <CalendarDays className="h-5 w-5" />
            <span>Events</span>
          </NavLink>

          <NavLink
            to="/app/polls"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors",
                isActive ? "text-forest font-semibold" : "text-ink-subtle"
              )
            }
          >
            <Vote className="h-5 w-5" />
            <span>Polls</span>
          </NavLink>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-[#132F2A]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-surface border-l border-border p-5 shadow-[var(--shadow-modal)]">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar src={user?.avatar} name={user?.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                  <p className="truncate text-xs text-ink-subtle">{user?.neighborhood}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-1 flex-1">
              {[
                { to: "/app/profile", label: "My Profile", icon: User },
                { to: "/app/saved", label: "Saved Items", icon: Bookmark },
                { to: "/app/settings", label: "Account Settings", icon: Settings },
              ].map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  <Icon className="h-4 w-4 text-ink-muted" />
                  <span>{label}</span>
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-terracotta hover:bg-terracotta-soft"
                >
                  <Shield className="h-4 w-4" />
                  <span>Admin Console</span>
                </NavLink>
              )}
            </div>

            <Button
              variant="outline"
              className="w-full justify-center text-danger border-danger/25 hover:bg-danger-soft"
              onClick={() => {
                setMobileMenuOpen(false)
                handleLogout()
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      )}

      {/* Quick Create Chooser Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Share with your neighborhood"
        description={`Everything you publish is shared directly with neighbors in ${user?.neighborhood || "your neighborhood"}.`}
        size="sm"
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleCreateChoice("/app/feed?compose=1")}
            className="flex w-full items-start gap-3.5 rounded-xl border border-border bg-surface p-3.5 text-left hover:border-forest/40 hover:bg-forest-soft/30 transition-colors"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-forest">
              <Home className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Neighborhood update</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Post up to 280 characters with up to 5 photos or videos.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCreateChoice("/app/events/new")}
            className="flex w-full items-start gap-3.5 rounded-xl border border-border bg-surface p-3.5 text-left hover:border-terracotta/50 hover:bg-terracotta-soft/30 transition-colors"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-terracotta-soft text-terracotta">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Community event</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Organize a meetup, sports match, workshop, festival, or charity drive.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCreateChoice("/app/polls?create=1")}
            className="flex w-full items-start gap-3.5 rounded-xl border border-border bg-surface p-3.5 text-left hover:border-forest/40 hover:bg-forest-soft/30 transition-colors"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-forest">
              <Vote className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Community poll</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Ask neighbors to vote on local ideas with single or multiple choices.
              </p>
            </div>
          </button>
        </div>
      </Modal>
    </div>
  )
}
