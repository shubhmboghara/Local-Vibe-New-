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
import {
  clearDemoMode,
  getDemoMode,
  setDemoMode,
  type DemoRole,
} from "@/lib/demo/demoState"
import { getActiveDemoUser, resetDemoDb } from "@/lib/demo/demoStore"
import type { User } from "@/types/api"

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isAdmin: boolean
  isLoading: boolean
  demoRole: DemoRole | null
  sessionError: string | null
  setUser: (user: User | null) => void
  refreshUser: () => Promise<User | null>
  enterDemoMode: (role: DemoRole) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUserState] = useState<User | null>(null)
  const [demoRole, setDemoRole] = useState<DemoRole | null>(() => getDemoMode())
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)

  const setUser = useCallback((nextUser: User | null) => {
    clearDemoMode()
    setDemoRole(null)
    setUserState(nextUser)
    if (nextUser) {
      setSessionError(null)
    }
  }, [])

  const enterDemoMode = useCallback(
    async (role: DemoRole) => {
      setDemoMode(role)
      setDemoRole(role)
      queryClient.clear()
      const demoUser = { ...getActiveDemoUser(role) }
      setUserState(demoUser)
      setSessionError(null)
      setIsLoading(false)
    },
    [queryClient]
  )

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const activeDemo = getDemoMode()
    if (activeDemo) {
      const demoUser = { ...getActiveDemoUser(activeDemo) }
      setUserState(demoUser)
      setDemoRole(activeDemo)
      setSessionError(null)
      return demoUser
    }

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
      const activeDemo = getDemoMode()
      if (activeDemo) {
        if (active) {
          setDemoRole(activeDemo)
          setUserState({ ...getActiveDemoUser(activeDemo) })
          setSessionError(null)
          setIsLoading(false)
        }
        return
      }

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
      clearDemoMode()
      setDemoRole(null)
      setUserState(null)
      queryClient.clear()
    })
    return () => setOnSessionExpired(null)
  }, [queryClient])

  const logout = useCallback(async () => {
    const wasDemo = getDemoMode() !== null
    try {
      if (!wasDemo) {
        await authApi.logout()
      }
    } catch {
      // Clear local session state even if server logout fails due to expired cookie.
    } finally {
      if (wasDemo) resetDemoDb()
      clearDemoMode()
      setDemoRole(null)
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
      demoRole,
      sessionError,
      setUser,
      refreshUser,
      enterDemoMode,
      logout,
    }),
    [user, isLoading, demoRole, sessionError, setUser, refreshUser, enterDemoMode, logout]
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
