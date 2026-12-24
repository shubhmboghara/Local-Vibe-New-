import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { usersApi } from "@/lib/api/users.api"
import { AuthShell } from "./AuthShell"
import { Button } from "@/components/ui/Button"
import { Field, Input } from "@/components/ui/FormControls"

const requestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
})

const confirmSchema = z
  .object({
    otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
    newPassword: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

type RequestValues = z.infer<typeof requestSchema>
type ConfirmValues = z.infer<typeof confirmSchema>

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<"request" | "confirm" | "done">("request")
  const [email, setEmail] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  const requestForm = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { email: "" },
  })

  const confirmForm = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: { otp: "", newPassword: "", confirmPassword: "" },
  })

  const onRequest = async (values: RequestValues) => {
    setFormError(null)
    try {
      const normalized = values.email.toLowerCase()
      await usersApi.forgotPasswordRequest(normalized)
      setEmail(normalized)
      setStep("confirm")
      toast.success("Password reset code sent to your email.")
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not send reset code."
      )
    }
  }

  const onConfirm = async (values: ConfirmValues) => {
    setFormError(null)
    try {
      await usersApi.forgotPasswordConfirm({
        email,
        otp: values.otp.trim(),
        newPassword: values.newPassword,
      })
      setStep("done")
      toast.success("Password updated successfully.")
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not reset password."
      )
    }
  }

  if (step === "done") {
    return (
      <AuthShell
        title="Password updated"
        subtitle="Your password has been reset. You can now sign in with it."
      >
        <div className="text-center space-y-5 py-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <Button size="lg" className="w-full" onClick={() => navigate("/login", { replace: true })}>
            Sign in now
          </Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={step === "request" ? "Reset your password" : "Set a new password"}
      subtitle={
        step === "request"
          ? "Enter your account email and we will send a 6-digit verification code."
          : `Enter the code sent to ${email} and choose a new password.`
      }
      footer={
        <>
          Remembered it?{" "}
          <Link to="/login" className="font-semibold text-forest hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {step === "request" ? (
        <form onSubmit={requestForm.handleSubmit(onRequest)} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {formError}
            </div>
          )}

          <Field
            label="Email address"
            htmlFor="forgot-email"
            error={requestForm.formState.errors.email?.message}
            required
          >
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              hasError={Boolean(requestForm.formState.errors.email)}
              {...requestForm.register("email")}
            />
          </Field>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={requestForm.formState.isSubmitting}
          >
            Send reset code
          </Button>
        </form>
      ) : (
        <form onSubmit={confirmForm.handleSubmit(onConfirm)} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {formError}
            </div>
          )}

          <Field
            label="6-digit OTP code"
            htmlFor="reset-otp"
            error={confirmForm.formState.errors.otp?.message}
            required
          >
            <Input
              id="reset-otp"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              className="tracking-[0.3em] text-center font-bold tabular-nums"
              hasError={Boolean(confirmForm.formState.errors.otp)}
              {...confirmForm.register("otp")}
            />
          </Field>

          <Field
            label="New password"
            htmlFor="reset-new-password"
            error={confirmForm.formState.errors.newPassword?.message}
            required
          >
            <Input
              id="reset-new-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              hasError={Boolean(confirmForm.formState.errors.newPassword)}
              {...confirmForm.register("newPassword")}
            />
          </Field>

          <Field
            label="Confirm new password"
            htmlFor="reset-confirm-password"
            error={confirmForm.formState.errors.confirmPassword?.message}
            required
          >
            <Input
              id="reset-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              hasError={Boolean(confirmForm.formState.errors.confirmPassword)}
              {...confirmForm.register("confirmPassword")}
            />
          </Field>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={confirmForm.formState.isSubmitting}
          >
            Reset password
          </Button>

          <button
            type="button"
            onClick={() => {
              setStep("request")
              setFormError(null)
            }}
            className="w-full text-center text-xs font-medium text-ink-subtle hover:text-ink"
          >
            Use a different email
          </button>
        </form>
      )}
    </AuthShell>
  )
}
