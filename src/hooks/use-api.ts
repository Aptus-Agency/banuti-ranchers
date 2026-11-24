"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api"

type UseApiOptions = {
  /** Re-fetch on this interval (ms) while the page is visible. */
  pollMs?: number
  /** Re-fetch when the tab regains focus. Default: true. */
  refetchOnFocus?: boolean
}

/**
 * Tiny fetch hook — { data, loading, error, refresh }.
 * Refetches when the tab regains focus and (optionally) on a poll interval,
 * so recorded events surface without a manual reload.
 */
export function useApi<T>(path: string | null, options?: UseApiOptions) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(!!path)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  // fetch whenever path or tick changes
  useEffect(() => {
    if (!path) return
    let cancelled = false
    setLoading(true)
    setError(null)
    api<T>(path)
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [path, tick])

  // refetch when the tab becomes visible / regains focus
  const wantFocus = options?.refetchOnFocus !== false
  useEffect(() => {
    if (!wantFocus) return
    const bump = () => {
      if (document.visibilityState === "visible") setTick((t) => t + 1)
    }
    window.addEventListener("focus", bump)
    document.addEventListener("visibilitychange", bump)
    return () => {
      window.removeEventListener("focus", bump)
      document.removeEventListener("visibilitychange", bump)
    }
  }, [wantFocus])

  // optional polling while visible
  const pollMs = options?.pollMs
  useEffect(() => {
    if (!pollMs || !path) return
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") setTick((t) => t + 1)
    }, pollMs)
    return () => clearInterval(interval)
  }, [pollMs, path])

  return { data, loading, error, refresh }
}
