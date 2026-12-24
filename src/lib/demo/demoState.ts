export type DemoRole = "user" | "admin"

export const DEMO_USER_EMAIL = "demo@localvibe.app"
export const DEMO_ADMIN_EMAIL = "admin@localvibe.app"

const STORAGE_KEY = "lv_preview_mode"

export function isDemoPreviewEnabled(): boolean {
  return import.meta.env.VITE_ENABLE_DEMO_PREVIEW !== "false"
}

export function getDemoMode(): DemoRole | null {
  if (!isDemoPreviewEnabled()) return null
  if (typeof window === "undefined") return null
  try {
    const val = window.sessionStorage.getItem(STORAGE_KEY)
    return val === "user" || val === "admin" ? val : null
  } catch {
    return null
  }
}

export function isDemoModeActive(): boolean {
  return getDemoMode() !== null
}

export function setDemoMode(role: DemoRole): void {
  if (!isDemoPreviewEnabled() || typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(STORAGE_KEY, role)
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
}

export function clearDemoMode(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage access errors.
  }
}

export function matchDemoEmail(email: string): DemoRole | null {
  if (!isDemoPreviewEnabled()) return null
  const normalized = email.trim().toLowerCase()
  if (normalized === DEMO_USER_EMAIL) return "user"
  if (normalized === DEMO_ADMIN_EMAIL) return "admin"
  return null
}
