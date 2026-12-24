import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useQueryClient } from "@tanstack/react-query"
import { authApi } from "@/lib/api/auth.api"
import { usersApi } from "@/lib/api/users.api"
import { ApiClientError, setOnSessionExpired } from "@/lib/api/client"
import type { User } from "@/types/api"

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isAdmin: boolean
  isLoading: boolean
  sessionError: string | null
  setUser: (user: User | null) => void
  refreshUser: () => Promise<User | null>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUserState] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)

  const setUser = useCallback((nextUser: User | null) => {
    setUserState(nextUser)
    if (nextUser) {
      setSessionError(null)
    }
  }, [])

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const current = await usersApi.getCurrentUser()
      setUserState(current)
      setSessionError(null)
      return current
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        setUserState(null)
        setSessionError(null)
      } else if (error instanceof ApiClientError && error.status === 403) {
        setUserState(null)
        setSessionError(error.message)
      } else if (error instanceof ApiClientError) {
        // Network/timeout/5xx error during boot: keep user logged out but surface the real reason.
        setSessionError(error.message)
      }
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    const restoreSession = async () => {
      try {
        const current = await usersApi.getCurrentUser()
        if (active) {
          setUserState(current)
          setSessionError(null)
        }
      } catch (error) {
        if (!active) return
        if (error instanceof ApiClientError && error.status === 401) {
          setUserState(null)
          setSessionError(null)
        } else if (error instanceof ApiClientError && error.status === 403) {
          setUserState(null)
          setSessionError(error.message)
        } else if (error instanceof ApiClientError) {
          setUserState(null)
          setSessionError(error.message)
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setOnSessionExpired(() => {
      setUserState(null)
      queryClient.clear()
    })
    return () => setOnSessionExpired(null)
  }, [queryClient])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Clear local session state even if server logout fails due to expired cookie.
    } finally {
      setUserState(null)
      setSessionError(null)
      queryClient.clear()
    }
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "admin",
      isLoading,
      sessionError,
      setUser,
      refreshUser,
      logout,
    }),
    [user, isLoading, sessionError, setUser, refreshUser, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider")
  }
  return ctx
}
