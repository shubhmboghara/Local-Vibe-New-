import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react"
import { cn } from "@/lib/utils/format"

interface FieldProps {
  label?: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  className?: string
  children: ReactNode
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-ink"
        >
          {label}
          {required && <span className="ml-0.5 text-terracotta">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-subtle">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(({ className, hasError, ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={hasError || undefined}
    className={cn(
      "h-10 w-full rounded-lg border bg-surface px-3 text-sm text-ink placeholder:text-ink-subtle/80 transition-colors",
      "focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/12",
      "disabled:bg-surface-muted disabled:text-ink-subtle disabled:cursor-not-allowed",
      hasError ? "border-danger focus:border-danger focus:ring-danger/12" : "border-border-strong",
      className
    )}
    {...props}
  />
))
Input.displayName = "Input"

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(({ className, hasError, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={hasError || undefined}
    className={cn(
      "w-full rounded-lg border bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle/80 transition-colors resize-y",
      "focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/12",
      "disabled:bg-surface-muted disabled:text-ink-subtle disabled:cursor-not-allowed",
      hasError ? "border-danger focus:border-danger focus:ring-danger/12" : "border-border-strong",
      className
    )}
    {...props}
  />
))
Textarea.displayName = "Textarea"

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(({ className, hasError, children, ...props }, ref) => (
  <select
    ref={ref}
    aria-invalid={hasError || undefined}
    className={cn(
      "h-10 w-full rounded-lg border bg-surface px-3 pr-8 text-sm text-ink transition-colors",
      "focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/12",
      "disabled:bg-surface-muted disabled:text-ink-subtle disabled:cursor-not-allowed",
      hasError ? "border-danger focus:border-danger focus:ring-danger/12" : "border-border-strong",
      className
    )}
    {...props}
  >
    {children}
  </select>
))
Select.displayName = "Select"
