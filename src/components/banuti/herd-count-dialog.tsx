"use client"

import { useEffect, useState } from "react"
import { ClipboardCheck } from "lucide-react"
import { toast } from "sonner"

import { api, serverTodayISO } from "@/lib/api"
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
 * Record today's physical head-count for one herd (pre-selected).
 * The system compares it to its own derived count and raises an alert on
 * any mismatch — it never "fixes" the records automatically.
 */
export function HeadCountDialog({
  herdId,
  herdName,
  expectedCount,
  onDone,
}: {
  herdId: number
  herdName: string
  expectedCount: number
  onDone?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    const countNum = Number(count)
    if (!countNum || countNum < 0) return toast.error("Enter the number of animals counted")
    setLoading(true)
    try {
      const res = await api<{ count: number }>("/counts", {
        method: "POST",
        body: JSON.stringify({ herd_id: herdId, date: when, count: countNum }),
      })
      if (res.count === expectedCount) {
        toast.success(`Saved — ${herdName} head-count (${res.count}) matches the system. All in order.`)
      } else {
        toast.warning(
          `Saved, but ${herdName} count (${res.count}) does not match the system (${expectedCount}). An alert was raised for the owners to resolve.`
        )
      }
      setOpen(false)
      setCount("")
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save count")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <ClipboardCheck className="size-4" /> Record head-count
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Head-count — {herdName}</DialogTitle>
          <DialogDescription>
            Count the animals physically present in {herdName}. The system compares this against its
            own records; a difference raises an alert instead of silently changing anything.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">System count today: </span>
            <span className="font-semibold">{expectedCount}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Physical count</Label>
              <Input type="number" value={count} onChange={(e) => setCount(e.target.value)} placeholder="e.g. 10" />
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
