"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  UserMenuContent,
  getInitials,
  useUserStatus,
  type UserInfo,
} from "@/components/user-menu-content"
import { useAuth } from "@/store/auth.store"

export function UserDropdown() {
  const { status, setStatus, current } = useUserStatus()
  const authUser = useAuth((s) => s.user)

  const user: UserInfo = {
    name: authUser?.name ?? "Not signed in",
    email: authUser?.username ?? "",
    avatar: "",
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="relative ml-2 h-10 w-10 rounded-full p-0 overflow-visible"
        >
          <Avatar className="h-10 w-10 rounded-full">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <span
            className={`absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background ${current.dot}`}
          />
        </Button>
      </DropdownMenuTrigger>

      <UserMenuContent
        user={user}
        status={status}
        onStatusChange={setStatus}
        side="bottom"
        align="end"
      />
    </DropdownMenu>
  )
}