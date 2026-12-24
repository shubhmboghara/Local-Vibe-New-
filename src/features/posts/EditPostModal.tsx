import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ImagePlus, X } from "lucide-react"
import { toast } from "sonner"
import { postsApi } from "@/lib/api/posts.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/Button"
import { Field, Textarea } from "@/components/ui/FormControls"
import { isVideoUrl } from "@/lib/utils/format"
import type { Post } from "@/types/api"

const MAX_CHARS = 280
const MAX_TOTAL_MEDIA = 5
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

interface EditPostModalProps {
  post: Post | null
  open: boolean
  onClose: () => void
}

export function EditPostModal({ post, open, onClose }: EditPostModalProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [content, setContent] = useState("")
  const [removedUrls, setRemovedUrls] = useState<string[]>([])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  useEffect(() => {
    if (post && open) {
      setContent(post.content || "")
      setRemovedUrls([])
      setNewFiles([])
      setFormError(null)
      setUploadProgress(null)
    }
  }, [post, open])

  const keptMedia = useMemo(
    () => (post?.media ?? []).filter((url) => !removedUrls.includes(url)),
    [post?.media, removedUrls]
  )

  const newPreviews = useMemo(
    () =>
      newFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
        isVideo: file.type.startsWith("video/"),
      })),
    [newFiles]
  )

  useEffect(() => {
    return () => {
      newPreviews.forEach((p) => URL.revokeObjectURL(p.url))
    }
  }, [newPreviews])

  const updateMutation = useMutation({
    mutationFn: () =>
      postsApi.updatePost(post!._id, {
        content: content.trim(),
        mediaToRemove: removedUrls,
        media: newFiles,
        onUploadProgress: newFiles.length > 0 ? (pct) => setUploadProgress(pct) : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.myPosts })
      if (post?.author?._id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.posts.userPosts(post.author._id) })
      }
      toast.success("Post updated.")
      onClose()
    },
    onError: (err) => {
      setUploadProgress(null)
      setFormError(err instanceof Error ? err.message : "Could not update post.")
    },
  })

  const totalCount = keptMedia.length + newFiles.length

  const handleAddFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? [])
    e.target.value = ""
    const remaining = MAX_TOTAL_MEDIA - totalCount
    if (remaining <= 0) {
      setFormError(`Maximum ${MAX_TOTAL_MEDIA} attachments per post.`)
      return
    }
    const valid = selected.filter((file) => file.size <= MAX_FILE_SIZE_BYTES)
    if (valid.length < selected.length) {
      setFormError("Files larger than 10 MB were skipped.")
    } else {
      setFormError(null)
    }
    setNewFiles((prev) => [...prev, ...valid.slice(0, remaining)])
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!post) return
    if (!content.trim() && totalCount === 0) {
      setFormError("A post must contain text or at least one attachment.")
      return
    }
    setFormError(null)
    updateMutation.mutate()
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit post" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Update text"
          htmlFor="edit-post-content"
          hint={`${content.length} / ${MAX_CHARS} characters`}
          error={formError || undefined}
        >
          <Textarea
            id="edit-post-content"
            rows={4}
            maxLength={MAX_CHARS}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your update…"
          />
        </Field>

        {(keptMedia.length > 0 || newPreviews.length > 0) && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">
              Attachments ({totalCount}/{MAX_TOTAL_MEDIA})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {keptMedia.map((url) => (
                <div
                  key={url}
                  className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface-muted"
                >
                  {isVideoUrl(url) ? (
                    <video src={url} className="h-full w-full object-cover" muted />
                  ) : (
                    <img src={url} alt="Existing media" className="h-full w-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => setRemovedUrls((prev) => [...prev, url])}
                    aria-label="Remove existing media"
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {newPreviews.map((item, idx) => (
                <div
                  key={item.url}
                  className="relative aspect-[4/3] overflow-hidden rounded-lg border border-forest/40 bg-surface-muted"
                >
                  {item.isVideo ? (
                    <video src={item.url} className="h-full w-full object-cover" muted />
                  ) : (
                    <img src={item.url} alt="New attachment" className="h-full w-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => setNewFiles((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove new attachment"
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {uploadProgress !== null && updateMutation.isPending && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-forest transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime"
              onChange={handleAddFiles}
              className="sr-only"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={totalCount >= MAX_TOTAL_MEDIA || updateMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              Add media
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={updateMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={updateMutation.isPending}>
              Save changes
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
