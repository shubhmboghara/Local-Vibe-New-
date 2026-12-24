import { useState, type FormEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { pollsApi } from "@/lib/api/polls.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/Button"
import { Field, Input, Select, Textarea } from "@/components/ui/FormControls"
import { POLL_DURATIONS, type PollDuration } from "@/types/api"

interface CreatePollModalProps {
  open: boolean
  onClose: () => void
  onCreated?: () => void
}

export function CreatePollModal({ open, onClose, onCreated }: CreatePollModalProps) {
  const queryClient = useQueryClient()
  const [question, setQuestion] = useState("")
  const [options, setOptions] = useState(["", ""])
  const [duration, setDuration] = useState<PollDuration>("7 Days")
  const [allowMultipleVotes, setAllowMultipleVotes] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const createMutation = useMutation({
    mutationFn: () =>
      pollsApi.createPoll({
        question: question.trim(),
        options: options.map((o) => o.trim()).filter(Boolean),
        duration,
        allowMultipleVotes,
      }),
    onSuccess: () => {
      setQuestion("")
      setOptions(["", ""])
      setDuration("7 Days")
      setAllowMultipleVotes(false)
      setFormError(null)
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.polls.myPolls })
      toast.success("Poll published.")
      onCreated?.()
      onClose()
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Could not create poll.")
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean)
    if (!question.trim()) {
      setFormError("Please enter a poll question.")
      return
    }
    if (cleanOptions.length < 2) {
      setFormError("Provide at least 2 distinct options.")
      return
    }
    setFormError(null)
    createMutation.mutate()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a neighborhood poll"
      description="Ask your neighbors to vote on a local question or decision."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {formError}
          </div>
        )}

        <Field
          label="Question"
          htmlFor="poll-question"
          hint={`${question.length} / 500 characters`}
          required
        >
          <Textarea
            id="poll-question"
            rows={2}
            maxLength={500}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Which day works best for the society cleanup?"
          />
        </Field>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-ink">
              Options <span className="text-terracotta">*</span>
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={options.length >= 6}
              onClick={() => setOptions((prev) => [...prev, ""])}
            >
              <Plus className="h-3.5 w-3.5" />
              Add option
            </Button>
          </div>

          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                value={opt}
                maxLength={100}
                onChange={(e) =>
                  setOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                }
                placeholder={`Option ${idx + 1}`}
                aria-label={`Option ${idx + 1}`}
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={`Remove option ${idx + 1}`}
                  className="rounded-lg p-2 text-ink-subtle hover:bg-danger-soft hover:text-danger transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <Field label="Duration" htmlFor="poll-duration">
            <Select
              id="poll-duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value as PollDuration)}
            >
              {POLL_DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>

          <label className="flex items-center gap-2.5 self-end h-10 px-3 rounded-lg border border-border bg-ivory/60 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allowMultipleVotes}
              onChange={(e) => setAllowMultipleVotes(e.target.checked)}
              className="h-4 w-4 accent-[#193D37]"
            />
            <span className="text-sm font-medium text-ink">Allow multiple choices</span>
          </label>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-border">
          <Button variant="outline" onClick={onClose} disabled={createMutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={createMutation.isPending}>
            Publish poll
          </Button>
        </div>
      </form>
    </Modal>
  )
}
