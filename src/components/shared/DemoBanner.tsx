import { useNavigate } from "react-router-dom"
import { Eye, LogOut, Shield, User } from "lucide-react"
import { useAuth } from "@/app/providers/AuthProvider"

export function DemoBanner() {
  const { demoRole, enterDemoMode, logout } = useAuth()
  const navigate = useNavigate()

  if (!demoRole) return null

  const switchRole = async () => {
    const nextRole = demoRole === "admin" ? "user" : "admin"
    await enterDemoMode(nextRole)
    navigate(nextRole === "admin" ? "/admin" : "/app/feed", { replace: true })
  }

  const exitPreview = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  return (
    <div
      role="status"
      className="border-b border-terracotta/25 bg-terracotta-soft px-4 py-2 text-xs text-[#7D3F20]"
    >
      <div className="mx-auto flex flex-wrap items-center justify-between gap-2 max-w-[1400px]">
        <div className="flex items-center gap-2 min-w-0">
          <Eye className="h-3.5 w-3.5 shrink-0 text-terracotta" />
          <span className="font-semibold">
            UI Preview Mode ({demoRole === "admin" ? "Admin" : "Neighbor"} · Vesu, Surat sample data)
          </span>
          <span className="hidden md:inline text-[#8D5031]">
            — Local fixtures only; no real backend requests or emails are sent.
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={switchRole}
            className="inline-flex items-center gap-1 rounded-md border border-terracotta/30 bg-white/80 px-2.5 py-1 font-semibold text-[#7D3F20] hover:bg-white transition-colors"
          >
            {demoRole === "admin" ? (
              <>
                <User className="h-3 w-3" />
                View as Neighbor
              </>
            ) : (
              <>
                <Shield className="h-3 w-3" />
                View as Admin
              </>
            )}
          </button>
          <button
            type="button"
            onClick={exitPreview}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-[#7D3F20] hover:bg-terracotta/15 transition-colors"
          >
            <LogOut className="h-3 w-3" />
            Exit
          </button>
        </div>
      </div>
    </div>
  )
}
