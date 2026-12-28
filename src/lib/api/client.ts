import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios"
import { isDemoModeActive } from "@/lib/demo/demoState"
import { demoAxiosAdapter } from "@/lib/demo/demoAdapter"
import type { ApiEnvelope } from "@/types/api"

const rawBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.DEV ? "http://localhost:780/api" : "/api")

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "")

export class ApiClientError extends Error {
  status: number
  errors: unknown[]
  isNetworkError: boolean
  isTimeout: boolean

  constructor(options: {
    message: string
    status?: number
    errors?: unknown[]
    isNetworkError?: boolean
    isTimeout?: boolean
  }) {
    super(options.message)
    this.name = "ApiClientError"
    this.status = options.status ?? 0
    this.errors = options.errors ?? []
    this.isNetworkError = options.isNetworkError ?? false
    this.isTimeout = options.isTimeout ?? false
  }
}

const SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/refresh-token",
  "/auth/logout",
  "/users/forgot-password-request",
  "/users/forgot-password-confirm",
]

let onSessionExpiredCallback: (() => void) | null = null
let refreshPromise: Promise<boolean> | null = null

export function setOnSessionExpired(handler: (() => void) | null) {
  onSessionExpiredCallback = handler
}

function shouldSkipRefresh(url?: string): boolean {
  if (!url) return false
  return SKIP_REFRESH_PATHS.some((path) => url.includes(path))
}

function defaultStatusMessage(status: number): string {
  switch (status) {
    case 400:
      return "Please check your details and try again."
    case 401:
      return "Your session has expired. Please sign in again."
    case 403:
      return "You do not have permission to perform this action."
    case 404:
      return "The requested item could not be found."
    case 409:
      return "This record already exists."
    case 413:
      return "Uploaded file is too large. Maximum size is 10 MB per file."
    case 429:
      return "Too many requests. Please wait a moment and try again."
    default:
      if (status >= 500) {
        return "Something went wrong on the server. Please try again shortly."
      }
      return "Unable to complete your request. Please try again."
  }
}

function extractErrorMessageFromString(raw: string, status: number): string {
  const trimmed = raw.trim()
  if (!trimmed) return defaultStatusMessage(status)

  // Express 5 default error handler emits HTML if no global JSON error middleware exists.
  if (trimmed.startsWith("<")) {
    const preMatch = trimmed.match(/<pre>([\s\S]*?)<\/pre>/i)
    if (preMatch?.[1]) {
      const firstLine = preMatch[1]
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .split("\n")[0]
        ?.replace(/^Error:\s*/i, "")
        .trim()

      // Avoid leaking file paths or stack traces.
      if (
        firstLine &&
        firstLine.length < 180 &&
        !firstLine.includes("/") &&
        !firstLine.includes("\\")
      ) {
        return firstLine
      }
    }
    return defaultStatusMessage(status)
  }

  return trimmed.length < 180 ? trimmed : defaultStatusMessage(status)
}

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error

  if (axios.isCancel(error)) {
    return new ApiClientError({
      message: "Request was cancelled.",
      status: 0,
    })
  }

  if (error instanceof AxiosError) {
    if (error.code === "ECONNABORTED" || error.message.toLowerCase().includes("timeout")) {
      return new ApiClientError({
        message: "Request timed out. Please check your connection and try again.",
        status: 0,
        isTimeout: true,
      })
    }

    if (!error.response) {
      return new ApiClientError({
        message: "Unable to reach the Local-Vibe server. Verify that the API is running and reachable.",
        status: 0,
        isNetworkError: true,
      })
    }

    const { status, data } = error.response
    let message = defaultStatusMessage(status)
    let errors: unknown[] = []

    if (typeof data === "string") {
      message = extractErrorMessageFromString(data, status)
    } else if (data && typeof data === "object") {
      const body = data as Record<string, unknown>
      if (typeof body.message === "string" && body.message.trim()) {
        message = body.message.trim()
      }
      if (Array.isArray(body.error)) {
        errors = body.error
      }
    }

    return new ApiClientError({ message, status, errors })
  }

  if (error instanceof Error) {
    return new ApiClientError({ message: error.message || defaultStatusMessage(500) })
  }

  return new ApiClientError({ message: defaultStatusMessage(500) })
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    Accept: "application/json",
  },
})

const refreshClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
})

let refreshGeneration = 0

async function runTokenRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post("/auth/refresh-token", {})
      .then(() => {
        refreshGeneration += 1
        return true
      })
      .catch((error: unknown) => {
        const failure = normalizeApiError(error)
        if (failure.status === 401 || failure.status === 403) return false
        // An unavailable server cannot tell us whether the cookie expired.
        throw failure
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

type RetryableConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
  _generation?: number
}

apiClient.interceptors.request.use((config) => {
  const retryConfig = config as RetryableConfig
  if (retryConfig._generation === undefined) {
    retryConfig._generation = refreshGeneration
  }
  if (isDemoModeActive()) {
    config.adapter = demoAxiosAdapter
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined
    const status = error.response?.status

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true
      // If another in-flight request already refreshed the session, replay without refreshing again.
      if (
        originalRequest._generation !== undefined &&
        originalRequest._generation < refreshGeneration
      ) {
        return apiClient(originalRequest)
      }
      const refreshed = await runTokenRefresh()
      if (refreshed) {
        originalRequest._generation = refreshGeneration
        return apiClient(originalRequest)
      }
      onSessionExpiredCallback?.()
    }

    return Promise.reject(normalizeApiError(error))
  }
)

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<ApiEnvelope<T>>(config)
  const payload = response.data
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data
  }
  return payload as T
}

export async function apiRequestWithMessage<T>(
  config: AxiosRequestConfig
): Promise<{ data: T; message: string }> {
  const response = await apiClient.request<ApiEnvelope<T>>(config)
  const payload = response.data
  return {
    data: payload.data,
    message: payload.message || "",
  }
}

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false
  if (error instanceof ApiClientError) {
    if (error.status >= 400 && error.status < 500) return false
  }
  return true
}
