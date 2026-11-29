"use client"

/**
 * Backend target.
 * - Set NEXT_PUBLIC_API_URL to point at an external API (e.g. the FastAPI
 *   backend at http://localhost:8000 for offline/local dev).
 * - Leave it unset to use the built-in Next.js API routes (/api/*) —
 *   same-origin, which is how the app runs on Vercel.
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || ""

const target = (path: string) => (API_URL ? `${API_URL}${path}` : `/api${path}`)

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function authHeaders(): Record<string, string> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("banuti-token") : null
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(target(path), {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers as Record<string, string>),
    },
  })

  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (typeof body?.detail === "string") detail = body.detail
      else if (Array.isArray(body?.detail)) detail = "Invalid input — check the form"
    } catch {
      /* keep default */
    }
    throw new ApiError(res.status, detail)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const formatUGX = (amount: number) =>
  new Intl.NumberFormat("en-UG", { maximumFractionDigits: 0 }).format(amount)

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"

export function daysBetween(a: string | Date, b: string | Date): number {
  const d1 = typeof a === "string" ? new Date(a) : a
  const d2 = typeof b === "string" ? new Date(b) : b
  return Math.floor((d2.getTime() - d1.getTime()) / 86_400_000)
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

let serverTodayCache: { date: string; fetchedAt: number } | null = null

/**
 * The server's "today" — used to default date fields so records line up with
 * the backend's notion of today (timezones can differ between browser & server).
 */
export async function serverTodayISO(): Promise<string> {
  const hour = 3_600_000
  if (serverTodayCache && Date.now() - serverTodayCache.fetchedAt < hour) {
    return serverTodayCache.date
  }
  try {
    const res = await api<{ date: string }>("/")
    serverTodayCache = { date: res.date, fetchedAt: Date.now() }
    return res.date
  } catch {
    return todayISO()
  }
}
