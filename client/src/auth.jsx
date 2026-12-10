import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { authApi, setAuthToken, setUnauthorizedHandler } from './api'

const STORAGE_KEY = 'student-directory:token'

const AuthContext = createContext(null)

function readStoredToken() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function storeToken(token) {
  try {
    if (token) window.localStorage.setItem(STORAGE_KEY, token)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* private browsing: fall back to in-memory only */
  }
}

/**
 * Holds the signed-in account and its API token.
 *
 * The token lives in localStorage so a refresh keeps the session; it is
 * verified against /api/auth/me/ on boot, and any 401 from the API clears it.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(readStoredToken)
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  const clearSession = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    setAuthToken(token)
    storeToken(token)
  }, [token])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  // Verify the stored token once on boot so a stale token cannot open the panel.
  useEffect(() => {
    let cancelled = false

    if (!token) {
      setUser(null)
      setReady(true)
      return undefined
    }

    setReady(false)
    authApi
      .me()
      .then((account) => {
        if (cancelled) return
        setUser(account)
        setReady(true)
      })
      .catch(() => {
        if (cancelled) return
        setToken(null)
        setUser(null)
        setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [token])

  const startSession = useCallback((data) => {
    // Apply the token before any follow-up request is made.
    setAuthToken(data.token)
    setToken(data.token)
    setUser(data.user)
    setReady(true)
  }, [])

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.login(credentials)
      startSession(data)
      return data
    },
    [startSession],
  )

  const register = useCallback(
    async (details) => {
      const data = await authApi.register(details)
      startSession(data)
      return data
    },
    [startSession],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* the local session is cleared either way */
    }
    setAuthToken(null)
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({ user, token, ready, login, register, logout }),
    [user, token, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside an AuthProvider')
  return context
}
