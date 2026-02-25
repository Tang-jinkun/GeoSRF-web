import axios from "axios"
import { API_BASE_URL } from "@/lib/utils"

export const httpClient = axios.create({
  baseURL: API_BASE_URL
})

// Guard against multiple simultaneous 401 redirects (e.g. from parallel requests)
let isRedirectingToLogin = false

// Client-side only: redirect to login on 401 (session/token expired)
if (typeof window !== "undefined") {
  httpClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401 && !isRedirectingToLogin) {
        isRedirectingToLogin = true
        const locale = window.location.pathname.match(/^\/([a-z]{2})(?:\/|$)/)?.[1] ?? "zh"
        // Sign out the NextAuth session first so the auth middleware doesn't
        // immediately redirect back from /login → /user
        try {
          const { signOut } = await import("next-auth/react")
          await signOut({ redirect: false })
        } catch (_) {
          // best-effort – continue to redirect regardless
        }
        window.location.href = `/${locale}/login`
      }
      return Promise.reject(error)
    }
  )
}

export const authHeaders = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined

export const buildUrl = (path: string) => {
  if (!path) return API_BASE_URL
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const normalized = path.startsWith("/") ? path : `/${path}`
  return `${API_BASE_URL}${normalized}`
}
