import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ImagePlus, MapPin, X } from "lucide-react"
import { toast } from "sonner"
import { postsApi } from "@/lib/api/posts.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { cn } from "@/lib/utils/format"

const MAX_CHARS = 280
const MAX_FILES = 5
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
const ACCEPTED_TYPES = "image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/x-matroska"

interface PostComposerProps {
  autoFocus?: boolean
  onCreated?: () => void
}

export function PostComposer({ autoFocus = false, onCreated }: PostComposerProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [content, setContent] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (autoFocus) {
      textareaRef.current?.focus()
    }
  }, [autoFocus])

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
        isVideo: file.type.startsWith("video/"),
      })),
    [files]
  )

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url))
    }
  }, [previews])

  const createMutation = useMutation({
    mutationFn: () =>
      postsApi.createPost({
        content,
        media: files,
        onUploadProgress: files.length > 0 ? (pct) => setUploadProgress(pct) : undefined,
      }),
    onSuccess: () => {
      setContent("")
      setFiles([])
      setUploadProgress(null)
      setFormError(null)
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.myPosts })
      toast.success("Update shared with your neighborhood.")
      onCreated?.()
    },
    onError: (err) => {
      setUploadProgress(null)
      const message = err instanceof Error ? err.message : "Failed to publish post."
      setFormError(message)
      toast.error(message)
    },
  })

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (selected.length === 0) return

    const remaining = MAX_FILES - files.length
    if (remaining <= 0) {
      setFormError(`You can attach up to ${MAX_FILES} photos or videos per post.`)
      return
    }

    const valid: File[] = []
    for (const file of selected) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setFormError(`"${file.name}" exceeds the 10 MB limit.`)
        continue
      }
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        setFormError(`"${file.name}" is not a supported image or video format.`)
        continue
      }
      valid.push(file)
    }

    if (valid.length > remaining) {
      setFormError(`Only ${MAX_FILES} attachments are allowed per post.`)
    } else {
      setFormError(null)
    }

    setFiles((prev) => [...prev, ...valid.slice(0, remaining)])
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
    setFormError(null)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!content.trim() && files.length === 0) {
      setFormError("Write a short update or attach at least one photo or video.")
      return
    }
    if (content.length > MAX_CHARS) {
      setFormError(`Post text cannot exceed ${MAX_CHARS} characters.`)
      return
    }
    setFormError(null)
    createMutation.mutate()
  }

  const remainingChars = MAX_CHARS - content.length

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-start gap-3">
        <Avatar src={user?.avatar} name={user?.name} size="md" className="hidden sm:flex mt-0.5" />
        <div className="min-w-0 flex-1 space-y-3">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              setContent(e.target.value)
              if (formError) setFormError(null)
            }}
            rows={3}
            maxLength={MAX_CHARS}
            placeholder={`Share an update with ${user?.neighborhood || "your neighborhood"}…`}
            aria-label="Create a neighborhood post"
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-ink placeholder:text-ink-subtle focus:outline-none"
          />

          {/* Previews */}
          {previews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {previews.map((item, idx) => (
                <div
                  key={item.url}
                  className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface-muted"
                >
                  {item.isVideo ? (
                    <video src={item.url} className="h-full w-full object-cover" muted />
                  ) : (
                    <img
                      src={item.url}
                      alt={`Attachment preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove attachment ${idx + 1}`}
                    disabled={createMutation.isPending}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-white hover:bg-ink transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {uploadProgress !== null && createMutation.isPending && (
            <div className="space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-forest transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[11px] font-medium text-ink-subtle tabular-nums">
                Uploading attachments… {uploadProgress}%
              </p>
            </div>
          )}

          {formError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_TYPES}
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={files.length >= MAX_FILES || createMutation.isPending}
              >
                <ImagePlus className="h-4 w-4 text-forest" />
                Media
                {files.length > 0 && (
                  <span className="tabular-nums text-ink-subtle">
                    ({files.length}/{MAX_FILES})
                  </span>
                )}
              </Button>

              {user?.neighborhood && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-ink-subtle">
                  <MapPin className="h-3 w-3 text-terracotta" />
                  {user.neighborhood}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "text-xs font-medium tabular-nums",
                  remainingChars < 30 ? "text-terracotta" : "text-ink-subtle"
                )}
              >
                {remainingChars}
              </span>
              <Button
                type="submit"
                size="sm"
                isLoading={createMutation.isPending}
                disabled={(!content.trim() && files.length === 0) || createMutation.isPending}
              >
                Post update
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
