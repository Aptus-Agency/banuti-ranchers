"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { LogOut, Bell, Settings2 } from "lucide-react"

import { useAuth } from "@/store/auth.store"

/* ---------- Types ---------- */
export type UserInfo = {
  name: string
  email: string
  avatar: string
}

export const STATUSES = [
  { value: "online", label: "Online", short: "Online", dot: "bg-emerald-500" },
]

/* ---------- Styles ---------- */
const itemClass =
  "h-8 cursor-pointer gap-3 rounded-lg px-2.5 text-sm " +
  "focus:bg-foreground/10 focus:text-foreground " +
  "[&>svg]:size-4.5! [&>svg]:text-muted-foreground! " +
  "focus:[&>svg]:text-foreground!"

const logoutClass =
  "h-8 cursor-pointer gap-3 rounded-lg px-2.5 text-sm text-destructive " +
  "focus:bg-destructive/10 focus:text-destructive " +
  "[&>svg]:size-4.5! [&>svg]:text-destructive!"

/* ---------- Helpers ---------- */
export function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function useUserStatus() {
  const [status, setStatus] = React.useState("online")
  const current = STATUSES.find((s) => s.value === status) ?? STATUSES[0]
  return { status, setStatus, current }
}

/* ---------- Shared dropdown content ---------- */
type UserMenuContentProps = Omit<
  React.ComponentProps<typeof DropdownMenuContent>,
  "children"
> & {
  user: UserInfo
  status: string
  onStatusChange: (value: string) => void
}

export function UserMenuContent({
  user,
  className,
  ...props
}: UserMenuContentProps) {
  const router = useRouter()
  const authUser = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const initials = getInitials(user.name)

  const handleLogout = () => {
    logout()
    router.push("/auth/basic/login")
  }

  return (
    <DropdownMenuContent
      sideOffset={10}
      collisionPadding={12}
      className={
        "max-h-(--radix-dropdown-menu-content-available-height) w-64 overflow-y-auto rounded-xl border border-border bg-popover/70 p-0 shadow-xl backdrop-blur-xl backdrop-saturate-150 " +
        (className ?? "")
      }
      {...props}
    >
      {/* Compact profile header */}
      <DropdownMenuLabel className="rounded-t-xl border-b border-border bg-foreground/5 p-0 font-normal">
        <div className="flex items-center gap-3 px-3 py-3">
          <span className="relative shrink-0">
            <Avatar className="size-10 rounded-xl ring-2 ring-border">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="rounded-xl">{initials}</AvatarFallback>
            </Avatar>
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-popover bg-emerald-500" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              {authUser?.role && (
                <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px] capitalize">
                  {authUser.role}
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {authUser?.phone || user.email}
            </p>
          </div>
        </div>
      </DropdownMenuLabel>

      <div className="p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuItem asChild className={itemClass}>
            <button type="button" onClick={() => router.push("/alerts")}>
              <Bell />
              Alerts
            </button>
          </DropdownMenuItem>
          {authUser?.role === "owner" && (
            <DropdownMenuItem asChild className={itemClass}>
              <button type="button" onClick={() => router.push("/users")}>
                <Settings2 />
                User management
              </button>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1 bg-border" />

        <DropdownMenuItem className={logoutClass} onClick={handleLogout}>
          <LogOut />
          Logout
        </DropdownMenuItem>
      </div>
    </DropdownMenuContent>
  )
}
