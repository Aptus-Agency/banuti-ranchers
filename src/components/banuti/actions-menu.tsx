"use client"

import { useState } from "react"
import {
  ArrowLeftRight,
  Banknote,
  ClipboardCheck,
  HeartHandshake,
  SearchCheck,
  ShoppingCart,
  ShoppingBag,
  Skull,
  Stethoscope,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import type { LucideIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

import { api } from "@/lib/api"
import { useInvalidateAfter, type MutationKind } from "@/lib/invalidation"
import {
  canManageHealth,
  canRecordDeaths,
  canRecordPurchases,
  canRecordSales,
  useAuth,
} from "@/store/auth.store"
import {
  DeathDialog,
  MarkSickDialog,
  MoveAnimalDialog,
  SellAnimalDialog,
} from "@/components/banuti/animal-actions"
import { HeadCountDialog } from "@/components/banuti/herd-count-dialog"
import { RecordBirthDialog } from "@/components/banuti/record-birth-dialog"
import { RecordExpenseDialog } from "@/components/banuti/record-expense-dialog"
import { RecordPurchaseDialog } from "@/components/banuti/record-purchase-dialog"

type ActionKind =
  | "movement"
  | "count"
  | "birth"
  | "sick"
  | "sale"
  | "purchase"
  | "expense"
  | "death"
  | "scan"

/** One header button for every common system action, gated by permissions. */
export function ActionsMenu() {
  const role = useAuth((s) => s.user?.role)
  const [active, setActive] = useState<ActionKind | null>(null)
  const [scanning, setScanning] = useState(false)
  const invalidateAfter = useInvalidateAfter()

  const closeActive = () => setActive(null)
  const done = (kind: MutationKind) => () => invalidateAfter(kind)

  async function runScan() {
    setScanning(true)
    try {
      const res = await api<{ new_alerts: number }>("/alerts/scan", { method: "POST" })
      toast.success(`Scan complete — ${res.new_alerts} new alert(s)`)
      invalidateAfter("scan")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Scan failed")
    } finally {
      setScanning(false)
    }
  }

  type Item = { kind: ActionKind; label: string; icon: LucideIcon; show: boolean }
  const sections: { label: string; items: Item[] }[] = [
    {
      label: "Field records",
      items: [
        { kind: "movement", label: "Record movement", icon: ArrowLeftRight, show: true },
        { kind: "count", label: "Record head-count", icon: ClipboardCheck, show: true },
        { kind: "birth", label: "Record birth", icon: HeartHandshake, show: true },
        { kind: "sick", label: "Mark animal sick", icon: Stethoscope, show: canManageHealth(role) },
      ],
    },
    {
      label: "Money",
      items: [
        { kind: "sale", label: "Record sale", icon: ShoppingCart, show: canRecordSales(role) },
        { kind: "purchase", label: "Record purchase", icon: ShoppingBag, show: canRecordPurchases(role) },
        { kind: "expense", label: "Record expense", icon: Banknote, show: true },
      ],
    },
    {
      label: "Records",
      items: [
        { kind: "death", label: "Record death", icon: Skull, show: canRecordDeaths(role) },
        { kind: "scan", label: "Run anomaly scan", icon: SearchCheck, show: true },
      ],
    },
  ]

  const anyVisible = sections.some((s) => s.items.some((i) => i.show))
  if (!anyVisible) return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="h-9 gap-1.5">
            <Zap className="size-4" />
            Actions
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {sections.map((section, si) => (
            <div key={section.label}>
              {si > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel>{section.label}</DropdownMenuLabel>
              {section.items
                .filter((i) => i.show)
                .map((item) => (
                  <DropdownMenuItem
                    key={item.kind}
                    onClick={() => {
                      if (item.kind === "scan") void runScan()
                      else setActive(item.kind)
                    }}
                    className="gap-2.5"
                  >
                    <item.icon className="size-4 text-muted-foreground" />
                    {item.kind === "scan" && scanning ? <span className="flex items-center gap-2"><Spinner className="size-3.5" /> Scanning…</span> : item.label}
                  </DropdownMenuItem>
                ))}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* one dialog mounted at a time; unmount resets its state */}
      {active === "movement" && (
        <MoveAnimalDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("movement")} />
      )}
      {active === "count" && (
        <HeadCountDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("count")} />
      )}
      {active === "birth" && (
        <RecordBirthDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("birth")} />
      )}
      {active === "sick" && (
        <MarkSickDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("sick")} />
      )}
      {active === "sale" && (
        <SellAnimalDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("sale")} />
      )}
      {active === "purchase" && (
        <RecordPurchaseDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("purchase")} />
      )}
      {active === "expense" && (
        <RecordExpenseDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("expense")} />
      )}
      {active === "death" && (
        <DeathDialog open onOpenChange={(o) => !o && closeActive()} onDone={done("death")} />
      )}
    </>
  )
}
