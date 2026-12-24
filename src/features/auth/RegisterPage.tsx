import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"
import { authApi } from "@/lib/api/auth.api"
import { AuthShell } from "./AuthShell"
import { Button } from "@/components/ui/Button"
import { Field, Input } from "@/components/ui/FormControls"

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  state: z.string().trim().min(2, "Enter your state"),
  city: z.string().trim().min(2, "Enter your city"),
  neighborhood: z.string().trim().min(2, "Enter your neighborhood name"),
})

type RegisterFormValues = z.infer<typeof registerSchema>

export function RegisterPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      state: "",
      city: "",
      neighborhood: "",
    },
  })

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null)
    try {
      const normalizedEmail = values.email.toLowerCase()
      await authApi.register({
        name: values.name,
        email: normalizedEmail,
        password: values.password,
        state: values.state,
        city: values.city,
        neighborhood: values.neighborhood,
      })
      toast.success("Account created! Enter the 6-digit code sent to your email.")
      navigate("/verify-otp", { state: { email: normalizedEmail } })
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Registration failed. Please try again."
      )
    }
  }

  return (
    <AuthShell
      title="Join your neighborhood"
      subtitle="Enter your details and neighborhood name. You'll verify your email with a one-time code next."
      footer={
        <>
          Already have an account?{" "}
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

        <Field label="Full name" htmlFor="reg-name" error={errors.name?.message} required>
          <Input
            id="reg-name"
            autoComplete="name"
            placeholder="Your full name"
            hasError={Boolean(errors.name)}
            {...register("name")}
          />
        </Field>

        <Field label="Email address" htmlFor="reg-email" error={errors.email?.message} required>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="reg-password"
          hint="Minimum 6 characters."
          error={errors.password?.message}
          required
        >
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password"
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

        <div className="border-t border-border pt-3 space-y-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Neighborhood location
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="State" htmlFor="reg-state" error={errors.state?.message} required>
              <Input
                id="reg-state"
                placeholder="e.g. Gujarat"
                hasError={Boolean(errors.state)}
                {...register("state")}
              />
            </Field>

            <Field label="City" htmlFor="reg-city" error={errors.city?.message} required>
              <Input
                id="reg-city"
                placeholder="e.g. Surat"
                hasError={Boolean(errors.city)}
                {...register("city")}
              />
            </Field>
          </div>

          <Field
            label="Neighborhood"
            htmlFor="reg-neighborhood"
            hint="Posts, events, polls, and search are matched to neighbors with this neighborhood name."
            error={errors.neighborhood?.message}
            required
          >
            <Input
              id="reg-neighborhood"
              placeholder="e.g. Vesu"
              hasError={Boolean(errors.neighborhood)}
              {...register("neighborhood")}
            />
          </Field>
        </div>

        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
          Create account &amp; send code
        </Button>
      </form>
    </AuthShell>
  )
}
