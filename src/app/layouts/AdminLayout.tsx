import { useState } from "react"
import { NavLink, Outlet, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Users,
  Vote,
  X,
} from "lucide-react"
import { useAuth } from "@/app/providers/AuthProvider"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { DemoBanner } from "@/components/shared/DemoBanner"
import { Avatar } from "@/components/ui/Avatar"
import { cn } from "@/lib/utils/format"
import { toast } from "sonner"

const ADMIN_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, end: false },
  { to: "/admin/posts", label: "Posts", icon: FileText, end: false },
  { to: "/admin/events", label: "Events", icon: CalendarDays, end: false },
  { to: "/admin/polls", label: "Polls", icon: Vote, end: false },
  { to: "/admin/comments", label: "Comments", icon: MessageSquare, end: false },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    toast.success("Signed out.")
    navigate("/", { replace: true })
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-forest-deep text-ivory">
      <div className="p-4 space-y-6">
        <div className="flex items-center justify-between px-1">
          <div>
            <BrandLogo inverted />
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/60">
              Moderation Console
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden rounded-lg p-1.5 text-ivory/70 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1">
          {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-white/14 text-white font-semibold"
                    : "text-ivory/75 hover:bg-white/8 hover:text-white"
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 pt-3">
          <NavLink
            to="/app/feed"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ivory/75 hover:bg-white/8 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Community app</span>
          </NavLink>
        </div>
      </div>

      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <Avatar src={user?.avatar} name={user?.name} size="sm" className="border-white/20" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-ivory/60">Administrator</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-semibold text-ivory/85 hover:bg-white/10 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-[#F3F2ED] text-ink flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-60 shrink-0 sticky top-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Overlay Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Operations &amp; Moderation
            </span>
          </div>
          <NavLink
            to="/app/feed"
            className="text-xs font-semibold text-forest hover:underline"
          >
            Exit to app
          </NavLink>
        </header>

        <DemoBanner />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
