import { useEffect, useState } from "react"
import { Modal } from "./Modal"
import { Button } from "./Button"
import { Field, Textarea } from "./FormControls"

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: (reason?: string) => void | Promise<void>
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: "danger" | "primary"
  isLoading?: boolean
  withReason?: boolean
  reasonLabel?: string
  reasonPlaceholder?: string
  requireReason?: boolean
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
  withReason = false,
  reasonLabel = "Reason (optional)",
  reasonPlaceholder = "Add a clear note explaining this action...",
  requireReason = false,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setReason("")
      setError(null)
    }
  }, [open])

  const handleConfirm = async () => {
    if (requireReason && !reason.trim()) {
      setError("Please provide a reason before proceeding.")
      return
    }
    setError(null)
    await onConfirm(withReason ? reason.trim() || undefined : undefined)
  }

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="space-y-4">
        <p className="text-sm text-ink-muted leading-relaxed">{description}</p>
        {withReason && (
          <Field
            label={reasonLabel}
            htmlFor="confirm-reason"
            required={requireReason}
            error={error || undefined}
          >
            <Textarea
              id="confirm-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              maxLength={300}
            />
          </Field>
        )}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={handleConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
