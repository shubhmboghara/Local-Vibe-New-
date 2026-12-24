import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff, Shield, User } from "lucide-react"
import { toast } from "sonner"
import { authApi } from "@/lib/api/auth.api"
import { ApiClientError } from "@/lib/api/client"
import { useAuth } from "@/app/providers/AuthProvider"
import {
  DEMO_ADMIN_EMAIL,
  DEMO_USER_EMAIL,
  isDemoPreviewEnabled,
  matchDemoEmail,
  type DemoRole,
} from "@/lib/demo/demoState"
import { AuthShell } from "./AuthShell"
import { Button } from "@/components/ui/Button"
import { Field, Input } from "@/components/ui/FormControls"

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser, enterDemoMode } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const demoEnabled = isDemoPreviewEnabled()

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    "/app/feed"

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const launchPreview = async (role: DemoRole) => {
    await enterDemoMode(role)
    toast.info(
      role === "admin"
        ? "Opened Admin Console in UI Preview Mode (sample data)."
        : "Opened Neighborhood App in UI Preview Mode (sample data)."
    )
    navigate(role === "admin" ? "/admin" : "/app/feed", { replace: true })
  }

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null)
    const demoRole = matchDemoEmail(values.email)
    if (demoRole) {
      await launchPreview(demoRole)
      return
    }

    try {
      const data = await authApi.login({
        email: values.email.toLowerCase(),
        password: values.password,
      })
      setUser(data.user)
      toast.success(`Welcome back, ${data.user.name}.`)
      navigate(fromPath.startsWith("/app") || fromPath.startsWith("/admin") ? fromPath : "/app/feed", {
        replace: true,
      })
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.status === 401 &&
        error.message.toLowerCase().includes("not verified")
      ) {
        const email = getValues("email").trim().toLowerCase()
        toast.info("Please verify your email to finish signing in. A new code was sent.")
        navigate("/verify-otp", { state: { email } })
        return
      }
      setFormError(
        error instanceof Error ? error.message : "Could not sign you in. Please try again."
      )
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with your verified email to return to your neighborhood."
      footer={
        <>
          New to Local-Vibe?{" "}
          <Link to="/register" className="font-semibold text-forest hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {formError}
          </div>
        )}

        <Field label="Email address" htmlFor="login-email" error={errors.email?.message} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="login-password"
          error={errors.password?.message}
          required
        >
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              hasError={Boolean(errors.password)}
              className="pr-10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-subtle hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-forest hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
          Sign in
        </Button>
      </form>

      {demoEnabled && (
        <div className="mt-6 border-t border-border pt-5 space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              Preview UI before connecting backend
            </p>
            <p className="text-xs text-ink-muted leading-relaxed">
              Sample local data only — real API requests are never replaced on error.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-auto py-2.5 px-3 flex-col items-start gap-0.5 text-left"
              onClick={() => launchPreview("user")}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-forest">
                <User className="h-3.5 w-3.5" />
                Neighbor preview
              </span>
              <span className="text-[11px] font-normal text-ink-subtle">
                {DEMO_USER_EMAIL}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-auto py-2.5 px-3 flex-col items-start gap-0.5 text-left"
              onClick={() => launchPreview("admin")}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-terracotta">
                <Shield className="h-3.5 w-3.5" />
                Admin preview
              </span>
              <span className="text-[11px] font-normal text-ink-subtle">
                {DEMO_ADMIN_EMAIL}
              </span>
            </Button>
          </div>
        </div>
      )}
    </AuthShell>
  )
}
