"use client"

import * as React from "react"
import {
  BookOpenCheck,
  House,
  LayoutGrid,
  ShoppingCart,
  Stethoscope,
  Bell,
  Users,
  ChartNoAxesCombined,
  Megaphone,
  type LucideIcon,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/store/auth.store"

type MenuItem = {
  title: string
  url: string
  icon?: LucideIcon
  items?: MenuItem[]
}

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const role = useAuth((s) => s.user?.role)
  const user = useAuth((s) => s.user)

  const navMain: MenuItem[] = [
    { title: "Dashboard", url: "/dashboard", icon: House },
    { title: "Herds", url: "/herds", icon: LayoutGrid },
    { title: "Animals", url: "/animals", icon: BookOpenCheck },
    { title: "SickBay", url: "/sickbay", icon: Stethoscope },
    ...(role === "owner" || role === "manager" || role === "worker"
      ? [{ title: "Sales & Expenses", url: "/finance", icon: ShoppingCart }]
      : []),
    ...(role === "owner" || role === "manager"
      ? [{ title: "Reports", url: "/reports", icon: ChartNoAxesCombined }]
      : []),
    { title: "Alerts", url: "/alerts", icon: Bell },
    ...(role === "owner"
      ? [{ title: "Users", url: "/users", icon: Users }]
      : []),
  ].filter(Boolean) as MenuItem[]

  return (
    <Sidebar collapsible="icon" className="z-50 sidebar-hover-glass" {...props}>
      <SidebarHeader className="h-16 justify-center border-b">
        <div className="flex items-center gap-2 px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:px-0">
          <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Megaphone className="size-4" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-medium">Banuti Ranchers</span>
            <span className="truncate text-xs">Aswa Ranch · Gulu</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="overflow-hidden">
        <ScrollArea className="h-full">
          <div className="flex min-h-full flex-col px-2">
            <NavMain items={navMain} />
          </div>
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter className="h-16 justify-center border-t">
        <NavUser
          user={{
            name: user?.name ?? "Not signed in",
            email: user?.username ?? "",
            avatar: "",
          }}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
