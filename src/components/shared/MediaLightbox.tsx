import { useEffect } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { isVideoUrl } from "@/lib/utils/format"

export interface MediaLightboxProps {
  media: string[]
  initialIndex: number
  open: boolean
  onClose: () => void
  onIndexChange: (index: number) => void
}

export function MediaLightbox({
  media,
  initialIndex,
  open,
  onClose,
  onIndexChange,
}: MediaLightboxProps) {
  const current = media[initialIndex]
  const hasMultiple = media.length > 1

  const goPrev = () => onIndexChange((initialIndex - 1 + media.length) % media.length)
  const goNext = () => onIndexChange((initialIndex + 1) % media.length)

  useEffect(() => {
    if (!open) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (hasMultiple && e.key === "ArrowLeft") goPrev()
      if (hasMultiple && e.key === "ArrowRight") goNext()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener("keydown", onKey)
    }
  })

  return (
    <AnimatePresence>
      {open && current && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1E1B]/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Media viewer"
          onClick={onClose}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          {hasMultiple && (
            <div className="absolute left-4 top-4 z-10 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white tabular-nums">
              {initialIndex + 1} / {media.length}
            </div>
          )}

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goPrev()
                }}
                aria-label="Previous media"
                className="absolute left-3 sm:left-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goNext()
                }}
                aria-label="Next media"
                className="absolute right-3 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="max-h-[86dvh] max-w-[92vw] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {isVideoUrl(current) ? (
              <video
                src={current}
                controls
                autoPlay
                className="max-h-[85dvh] max-w-full rounded-lg"
              />
            ) : (
              <img
                src={current}
                alt={`Attachment ${initialIndex + 1}`}
                className="max-h-[85dvh] max-w-full rounded-lg object-contain"
              />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
