import { forwardRef, type ButtonHTMLAttributes } from "react"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils/format"

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "terracotta"

export type ButtonSize = "sm" | "md" | "lg" | "icon"

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-forest text-ivory hover:bg-forest-hover active:bg-forest-deep border border-transparent shadow-xs",
  secondary:
    "bg-surface-muted text-ink hover:bg-[#e5e0d7] active:bg-[#dcd6cb] border border-transparent",
  outline:
    "bg-surface text-ink hover:bg-surface-subtle active:bg-surface-muted border border-border",
  ghost:
    "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-muted/70 border border-transparent",
  danger:
    "bg-danger text-white hover:bg-[#9c3429] active:bg-[#872c23] border border-transparent",
  terracotta:
    "bg-terracotta text-white hover:bg-terracotta-hover active:bg-[#a95831] border border-transparent",
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs font-semibold gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm font-semibold gap-2 rounded-lg",
  lg: "h-11 px-5 text-sm font-semibold gap-2 rounded-lg",
  icon: "h-9 w-9 p-0 rounded-lg",
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 select-none disabled:opacity-55 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        {children}
      </button>
    )
  }
)

Button.displayName = "Button"
