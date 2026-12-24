import { useEffect, useRef, useState, type ChangeEvent } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, ImagePlus, X } from "lucide-react"
import { toast } from "sonner"
import { eventsApi } from "@/lib/api/events.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { Button } from "@/components/ui/Button"
import { Field, Input, Select, Textarea } from "@/components/ui/FormControls"
import { Skeleton } from "@/components/ui/Skeleton"
import { EVENT_CATEGORIES, type EventCategory } from "@/types/api"

const eventSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(100, "Max 100 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the event in at least 10 characters")
    .max(1000, "Max 1000 characters"),
  category: z.enum(EVENT_CATEGORIES),
  date: z.string().min(1, "Event date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  venue: z.string().trim().min(2, "Venue is required"),
  location: z.string().trim().optional(),
  organizer: z.string().trim().optional(),
  maxParticipants: z.string().optional(),
  registrationLink: z.string().trim().optional(),
})

type EventFormValues = z.infer<typeof eventSchema>

export function EventFormPage() {
  const { eventId } = useParams()
  const isEditing = Boolean(eventId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [bannerPreview, setBannerPreview] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const existingQuery = useQuery({
    queryKey: queryKeys.events.detail(eventId || ""),
    queryFn: ({ signal }) => eventsApi.getEventById(eventId!, signal),
    enabled: isEditing,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "Community",
      date: "",
      startTime: "",
      endTime: "",
      venue: "",
      location: "",
      organizer: "",
      maxParticipants: "",
      registrationLink: "",
    },
  })

  useEffect(() => {
    const evt = existingQuery.data
    if (!evt) return
    const dateVal = evt.date ? new Date(evt.date).toISOString().slice(0, 10) : ""
    reset({
      title: evt.title,
      description: evt.description,
      category: evt.category as EventCategory,
      date: dateVal,
      startTime: evt.startTime,
      endTime: evt.endTime,
      venue: evt.venue,
      location: evt.location || "",
      organizer: evt.organizer || "",
      maxParticipants: evt.maxParticipants ? String(evt.maxParticipants) : "",
      registrationLink: evt.registrationLink || "",
    })
    if (evt.banner) {
      setBannerPreview(evt.banner)
    }
  }, [existingQuery.data, reset])

  useEffect(() => {
    return () => {
      if (bannerPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(bannerPreview)
      }
    }
  }, [bannerPreview])

  const mutation = useMutation({
    mutationFn: (values: EventFormValues) => {
      const payload = {
        ...values,
        maxParticipants: values.maxParticipants ? Number(values.maxParticipants) : 0,
        banner: bannerFile,
      }
      return isEditing && eventId
        ? eventsApi.updateEvent(eventId, payload)
        : eventsApi.createEvent(payload)
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.events.feed })
      queryClient.invalidateQueries({ queryKey: queryKeys.events.myEvents })
      queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(saved._id) })
      toast.success(isEditing ? "Event updated." : "Event published to your neighborhood!")
      navigate(`/app/events/${saved._id}`, { replace: true })
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Could not save event.")
    },
  })

  const handleBannerChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setFormError("Banner image must be 10 MB or smaller.")
      return
    }
    setBannerFile(file)
    setBannerPreview(URL.createObjectURL(file))
    setFormError(null)
  }

  if (isEditing && existingQuery.isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1">
        <Link
          to={isEditing && eventId ? `/app/events/${eventId}` : "/app/events"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-forest mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {isEditing ? "Edit event" : "Host a community event"}
        </h1>
        <p className="text-sm text-ink-muted">
          Share event details with neighbors. External registration links are optional.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        className="rounded-2xl border border-border bg-surface p-5 sm:p-7 space-y-5 shadow-[var(--shadow-card)]"
        noValidate
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {formError}
          </div>
        )}

        {/* Banner upload */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-ink">
            Event banner <span className="text-ink-subtle font-normal">(optional)</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleBannerChange}
            className="sr-only"
          />
          {bannerPreview ? (
            <div className="relative aspect-[16/9] max-h-60 w-full overflow-hidden rounded-xl border border-border bg-surface-muted">
              <img src={bannerPreview} alt="Event banner preview" className="h-full w-full object-cover" />
              <div className="absolute right-2.5 top-2.5 flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Change
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setBannerFile(null)
                    setBannerPreview(null)
                  }}
                  aria-label="Remove banner preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink/80 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-ivory/70 py-8 text-center hover:border-forest/50 hover:bg-forest-soft/25 transition-colors"
            >
              <ImagePlus className="h-6 w-6 text-forest" />
              <span className="text-sm font-semibold text-ink">Upload banner image</span>
              <span className="text-xs text-ink-subtle">JPG, PNG, or WebP up to 10 MB</span>
            </button>
          )}
        </div>

        <Field label="Event title" htmlFor="event-title" error={errors.title?.message} required>
          <Input
            id="event-title"
            placeholder="e.g. Sunday Morning Park Cleanup"
            maxLength={100}
            hasError={Boolean(errors.title)}
            {...register("title")}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Category" htmlFor="event-category" error={errors.category?.message} required>
            <Select id="event-category" hasError={Boolean(errors.category)} {...register("category")}>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Date" htmlFor="event-date" error={errors.date?.message} required>
            <Input id="event-date" type="date" hasError={Boolean(errors.date)} {...register("date")} />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Start time" htmlFor="event-start" error={errors.startTime?.message} required>
            <Input
              id="event-start"
              type="time"
              hasError={Boolean(errors.startTime)}
              {...register("startTime")}
            />
          </Field>
          <Field label="End time" htmlFor="event-end" error={errors.endTime?.message} required>
            <Input
              id="event-end"
              type="time"
              hasError={Boolean(errors.endTime)}
              {...register("endTime")}
            />
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor="event-desc"
          error={errors.description?.message}
          hint="Max 1,000 characters."
          required
        >
          <Textarea
            id="event-desc"
            rows={4}
            maxLength={1000}
            placeholder="Share what neighbors can expect, what to bring, and any schedule notes."
            hasError={Boolean(errors.description)}
            {...register("description")}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Venue" htmlFor="event-venue" error={errors.venue?.message} required>
            <Input
              id="event-venue"
              placeholder="e.g. Community Park Gate 2"
              hasError={Boolean(errors.venue)}
              {...register("venue")}
            />
          </Field>
          <Field label="Area / address note" htmlFor="event-location">
            <Input
              id="event-location"
              placeholder="Optional landmark or street"
              {...register("location")}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Organizer name" htmlFor="event-organizer" hint="Defaults to your name.">
            <Input
              id="event-organizer"
              placeholder="Optional group or host name"
              {...register("organizer")}
            />
          </Field>
          <Field
            label="Informational capacity"
            htmlFor="event-capacity"
            hint="Displayed as guidance only (no in-app RSVP tracking)."
          >
            <Input
              id="event-capacity"
              type="number"
              min={0}
              placeholder="0 for unlimited"
              {...register("maxParticipants")}
            />
          </Field>
        </div>

        <Field
          label="External registration link"
          htmlFor="event-reg-link"
          hint="Optional URL opened in a new tab."
        >
          <Input
            id="event-reg-link"
            type="url"
            placeholder="https://..."
            {...register("registrationLink")}
          />
        </Field>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-border">
          <Button
            variant="outline"
            onClick={() => navigate(isEditing && eventId ? `/app/events/${eventId}` : "/app/events")}
          >
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {isEditing ? "Save event changes" : "Publish event"}
          </Button>
        </div>
      </form>
    </div>
  )
}
