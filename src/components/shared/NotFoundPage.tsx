import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { Button } from "@/components/ui/Button"

export function NotFoundPage() {
  return (
    <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-5">
        <BrandLogo className="justify-center" />
        <p className="text-sm font-bold uppercase tracking-widest text-terracotta">404</p>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          That link doesn't lead to a page in Local-Vibe. Return home or head back to your neighborhood feed.
        </p>
        <div className="flex justify-center gap-3 pt-1">
          <Link to="/app/feed">
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Go to feed
            </Button>
          </Link>
          <Link to="/">
            <Button variant="outline">Welcome page</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
