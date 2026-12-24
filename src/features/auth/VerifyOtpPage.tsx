import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { CheckCircle2, Mail } from "lucide-react"
import { toast } from "sonner"
import { authApi } from "@/lib/api/auth.api"
import { AuthShell } from "./AuthShell"
import { Button } from "@/components/ui/Button"
import { Field, Input } from "@/components/ui/FormControls"

const verifySchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code"),
})

type VerifyFormValues = z.infer<typeof verifySchema>

export function VerifyOtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const prefilledEmail = (location.state as { email?: string } | null)?.email || ""
  const [cooldown, setCooldown] = useState(prefilledEmail ? 60 : 0)
  const [resending, setResending] = useState(false)
  const [verified, setVerified] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: prefilledEmail, otp: "" },
  })

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const onSubmit = async (values: VerifyFormValues) => {
    setFormError(null)
    try {
      await authApi.verifyOtp({
        email: values.email.toLowerCase(),
        otp: values.otp.trim(),
      })
      setVerified(true)
      toast.success("Email verified! You can now sign in.")
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Invalid or expired OTP. Please try again."
      )
    }
  }

  const handleResend = async () => {
    const email = getValues("email").trim().toLowerCase()
    if (!email) {
      setFormError("Enter your email address first to resend a code.")
      return
    }
    setFormError(null)
    setResending(true)
    try {
      await authApi.resendOtp(email)
      setCooldown(60)
      toast.success("A new 6-digit verification code has been sent.")
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not resend OTP right now."
      )
    } finally {
      setResending(false)
    }
  }

  if (verified) {
    return (
      <AuthShell
        title="Email verified"
        subtitle="Your account is active and ready to sign in."
      >
        <div className="text-center space-y-5 py-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-ink-muted leading-relaxed">
            Sign in with your email and password to join your neighborhood feed, events, and polls.
          </p>
          <Button size="lg" className="w-full" onClick={() => navigate("/login", { replace: true })}>
            Continue to sign in
          </Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your inbox. Codes expire after 10 minutes."
      footer={
        <>
          Back to{" "}
          <Link to="/login" className="font-semibold text-forest hover:underline">
            Sign in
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

        <div className="flex items-center gap-2.5 rounded-lg bg-forest-soft/70 px-3.5 py-2.5 text-xs text-forest">
          <Mail className="h-4 w-4 shrink-0" />
          <span>Check your spam or promotions folder if you do not see the email right away.</span>
        </div>

        <Field label="Email address" htmlFor="verify-email" error={errors.email?.message} required>
          <Input
            id="verify-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <Field
          label="6-digit OTP code"
          htmlFor="verify-otp"
          error={errors.otp?.message}
          required
        >
          <Input
            id="verify-otp"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            className="tracking-[0.3em] text-center font-bold tabular-nums text-base"
            hasError={Boolean(errors.otp)}
            {...register("otp")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
          Verify email
        </Button>

        <div className="pt-2 flex items-center justify-between text-xs text-ink-muted">
          <span>Didn't receive a code?</span>
          <button
            type="button"
            disabled={cooldown > 0 || resending}
            onClick={handleResend}
            className="font-semibold text-forest hover:underline disabled:text-ink-subtle disabled:no-underline disabled:cursor-not-allowed tabular-nums"
          >
            {resending
              ? "Sending…"
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : "Resend code"}
          </button>
        </div>
      </form>
    </AuthShell>
  )
}
