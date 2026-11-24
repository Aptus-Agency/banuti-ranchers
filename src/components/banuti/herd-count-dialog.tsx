"use client"

import { useEffect, useState } from "react"
import { ClipboardCheck } from "lucide-react"
import { toast } from "sonner"

import { api, serverTodayISO } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { AnimalLite, HerdSelect, type HerdOption } from "@/components/banuti/pickers"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/**
 * Record today's physical head-count for a herd.
 * Context mode: herd pre-selected (herd detail page).
 * Controlled/picker mode: choose the herd inside the dialog (header Actions menu).
 * The system compares the physical count to its own derived count and raises an
 * alert on any mismatch — it never "fixes" the records automatically.
 */
export function HeadCountDialog({
  open: openProp,
  onOpenChange,
  trigger,
  herdId,
  herdName,
  expectedCount,
  onDone,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: React.ReactNode
  herdId?: number
  herdName?: string
  expectedCount?: number
  onDone?: () => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    else setInternalOpen(next)
  }

  const { data: herds } = useApi<HerdOption[]>("/herds")
  const { data: animals } = useApi<AnimalLite[]>("/animals?live_only=true")

  const [pickedHerd, setPickedHerd] = useState("")
  const [count, setCount] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  const hasContext = herdId !== undefined
  const effectiveHerdId = hasContext ? herdId : Number(pickedHerd)
  const effectiveHerdName = hasContext
    ? herdName ?? "herd"
    : (herds ?? []).find((h) => h.id === Number(pickedHerd))?.name ?? "herd"
  const expected =
    expectedCount !== undefined
      ? expectedCount
      : (animals ?? []).filter((a) => a.current_herd_id === effectiveHerdId).length

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    const countNum = Number(count)
    if (!effectiveHerdId) return toast.error("Choose the herd")
    if (!countNum || countNum < 0) return toast.error("Enter the number of animals counted")
    setLoading(true)
    try {
      const res = await api<{ count: number }>("/counts", {
        method: "POST",
        body: JSON.stringify({ herd_id: effectiveHerdId, date: when, count: countNum }),
      })
      if (res.count === expected) {
        toast.success(
          `Saved — ${effectiveHerdName} head-count (${res.count}) matches the system. All in order.`
        )
      } else {
        toast.warning(
          `Saved, but ${effectiveHerdName} count (${res.count}) does not match the system (${expected}). An alert was raised for the owners to resolve.`
        )
      }
      setPickedHerd("")
      setCount("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save count")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* default button so context usages (herd page) work without passing a trigger */}
      {(trigger || openProp === undefined) && (
        <DialogTrigger asChild>
          {trigger ?? (
            <Button size="sm">
              <ClipboardCheck className="size-4" /> Record head-count
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Head-count — {effectiveHerdName}</DialogTitle>
          <DialogDescription>
            Count the animals physically present. The system compares this against its own
            records; a difference raises an alert instead of silently changing anything.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">System count today: </span>
            <span className="font-semibold">{effectiveHerdId ? expected : "—"}</span>
          </div>
          {!hasContext && (
            <div className="grid gap-1.5">
              <Label>Herd</Label>
              <HerdSelect value={pickedHerd} onChange={setPickedHerd} herds={herds ?? []} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Physical count</Label>
              <Input
                type="number"
                value={count}
                onChange={(e) => setCount(e.target.value)}
                placeholder="e.g. 10"
                disabled={!hasContext && !pickedHerd}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Date</Label>
              <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? "Saving…" : "Save count"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
