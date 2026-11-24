"use client"

import { useInvalidate } from "@/hooks/use-api"

/**
 * Central map of "what does each mutation touch" — one place to declare so the
 * header actions menu and every page stay in sync. Invalidating these paths
 * makes react-query refetch them everywhere instantly (no polling).
 */
export type MutationKind =
  | "movement"
  | "sick"
  | "sale"
  | "purchase"
  | "expense"
  | "birth"
  | "count"
  | "death"
  | "health"
  | "scan"
  | "user"

const PATHS: Record<MutationKind, string[]> = {
  movement: ["/animals", "/herds", "/dashboard", "/movements"],
  sick: ["/animals", "/herds", "/health", "/dashboard", "/movements"],
  sale: ["/finance", "/reports", "/dashboard", "/alerts", "/animals"],
  purchase: ["/finance", "/reports", "/dashboard", "/animals", "/herds"],
  expense: ["/finance", "/reports", "/dashboard"],
  birth: ["/animals", "/herds", "/dashboard", "/reports"],
  count: ["/counts", "/alerts", "/dashboard", "/herds", "/animals"],
  death: ["/animals", "/herds", "/dashboard", "/alerts", "/reports", "/health"],
  health: ["/health", "/animals", "/dashboard", "/alerts", "/herds", "/counts", "/reports", "/movements"],
  scan: ["/alerts", "/dashboard"],
  user: ["/users"],
}

export function useInvalidateAfter() {
  const invalidate = useInvalidate()
  return (kind: MutationKind) => invalidate(...PATHS[kind])
}
