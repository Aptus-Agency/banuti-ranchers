"use client"

import { useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api"

/**
 * Fetches an API path through TanStack Query, cached & deduped by path.
 * Same contract as before: { data, loading, error, refresh }.
 * - data refreshes on focus, on navigation (when older than staleTime),
 *   and instantly when a mutation invalidates its path.
 * - pass `null` for the path to disable the query (e.g. wrong role).
 */
export function useApi<T>(path: string | null) {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: [path],
    queryFn: () => api<T>(path as string),
    enabled: !!path,
  })

  const refresh = useCallback(() => {
    void refetch()
  }, [refetch])

  return {
    data: data ?? null,
    loading: !!path && isPending,
    error: error instanceof Error ? error.message : null,
    refresh,
  }
}

/**
 * Invalidate every cached query whose path starts with one of the given
 * prefixes — this is what makes recorded events appear everywhere at once
 * (no polling): the mutation's onDone declares what it affected, and active
 * queries refetch immediately.
 *
 * Example: useInvalidate()("/alerts", "/dashboard", "/animals")
 */
export function useInvalidate() {
  const queryClient = useQueryClient()
  return useCallback(
    (...prefixes: string[]) => {
      return Promise.all(
        prefixes.map((prefix) =>
          queryClient.invalidateQueries({
            predicate: (query) =>
              typeof query.queryKey[0] === "string" &&
              (query.queryKey[0] as string).startsWith(prefix),
          })
        )
      )
    },
    [queryClient]
  )
}
