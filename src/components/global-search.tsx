"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { VisuallyHidden } from "radix-ui"
import { useAuth } from "@/store/auth.store"
import {
  Search,
  LayoutDashboard,
  BarChart3,
  Users,
  Bell,
  BookOpenCheck,
  LayoutGrid,
  ShoppingCart,
  Stethoscope,
  ArrowRight,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { DialogTitle } from "@/components/ui/dialog"

const pagesItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Herds", href: "/herds", icon: LayoutGrid },
  { label: "Animals", href: "/animals", icon: BookOpenCheck },
  { label: "SickBay", href: "/sickbay", icon: Stethoscope },
  { label: "Sales & Expenses", href: "/finance", icon: ShoppingCart },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Alerts", href: "/alerts", icon: Bell },
]

const adminItems = [
  { label: "Users", href: "/users", icon: Users },
]

export function GlobalSearch() {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  const canManageUsers = useAuth((s) => s.user?.role) === "owner"

  const renderItems = (items: typeof pagesItems) =>
    items.map(({ label, href, icon: Icon }) => (
      <CommandItem
        key={href}
        value={label}
        onSelect={() => go(href)}
        className="flex items-center gap-2 px-2 py-2 rounded-md cursor-pointer"
      >
        <Icon className="size-4 text-muted-foreground" />
        <span>{label}</span>
        <CommandShortcut>
          <ArrowRight className="size-3 opacity-40" />
        </CommandShortcut>
      </CommandItem>
    ))

  return (
    <>
      {/* Mobile */}
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full h-10 w-10 flex xl:hidden"
        onClick={() => setOpen(true)}
      >
        <Search className="size-5" />
      </Button>

      {/* Desktop */}
      <Button
        variant="ghost"
        className="rounded-full hidden xl:flex items-center w-[280px] gap-2 h-9 px-4 border border-border justify-between bg-muted/40 hover:bg-muted/80 transition"
        onClick={() => setOpen(true)}
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          <Search className="size-5" />
          <span className="text-sm">Type to search...</span>
        </div>
        <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
          ⌘K
        </kbd>
      </Button>

      {/* Dialog */}
      <CommandDialog open={open} onOpenChange={setOpen}>
        <VisuallyHidden.Root>
          <DialogTitle>Global Search</DialogTitle>
        </VisuallyHidden.Root>

        <Command>
          <CommandInput placeholder="Search pages, actions..." />

          <CommandList className="max-h-[400px] overflow-y-auto">
            <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
              No results found.
            </CommandEmpty>

            <CommandGroup heading="Pages">
              {renderItems(pagesItems)}
            </CommandGroup>

            <CommandSeparator />

            {canManageUsers && (
              <CommandGroup heading="Administration">
                {renderItems(adminItems )}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}