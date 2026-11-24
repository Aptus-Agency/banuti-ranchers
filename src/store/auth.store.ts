"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

export type Role = "owner" | "manager" | "vet" | "worker"

export type CurrentUser = {
  id: number
  name: string
  username: string
  role: Role
  phone: string | null
}

type AuthState = {
  token: string | null
  user: CurrentUser | null
  setAuth: (token: string, user: CurrentUser) => void
  logout: () => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => {
        if (typeof window !== "undefined") localStorage.setItem("banuti-token", token)
        set({ token, user })
      },
      logout: () => {
        if (typeof window !== "undefined") localStorage.removeItem("banuti-token")
        set({ token: null, user: null })
      },
    }),
    {
      name: "banuti-auth",
      partialize: (s) => ({ token: s.token, user: s.user }),
      onRehydrateStorage: () => (state) => {
        if (typeof window !== "undefined") {
          if (state?.token) localStorage.setItem("banuti-token", state.token)
          else localStorage.removeItem("banuti-token")
        }
      },
    }
  )
)

/* ----- role helpers (owner has full permissions on all resources) ----- */
export const canRecordMovement = (r?: Role | null) => !!r
export const canManageHealth = (r?: Role | null) =>
  r === "owner" || r === "manager" || r === "vet"
export const canRecordSales = (r?: Role | null) =>
  r === "owner" || r === "manager"
export const canRecordPurchases = (r?: Role | null) =>
  r === "owner" || r === "manager"
export const canRecordDeaths = (r?: Role | null) =>
  r === "owner" || r === "manager"
export const canSeeReports = (r?: Role | null) => r === "owner" || r === "manager"
export const canManageUsers = (r?: Role | null) => r === "owner"
export const canResolveAlerts = (r?: Role | null) =>
  r === "owner" || r === "manager"
