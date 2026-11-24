"use client"

import { useEffect, useState } from "react"
import { Plus } from "lucide-react"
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
import { NativeSelect } from "@/components/ui/native-select"

/**
 * Record an expense. Context mode (finance page) shows a "Record expense"
 * trigger button; controlled mode (header Actions menu) is opened externally.
 */
export function RecordExpenseDialog({
  open: openProp,
  onOpenChange,
  trigger,
  onDone,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: React.ReactNode
  onDone?: () => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    else setInternalOpen(next)
  }

  const [category, setCategory] = useState("feed")
  const [amount, setAmount] = useState("")
  const [when, setWhen] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    const amountNum = Number(amount)
    if (!amountNum || amountNum <= 0) return toast.error("Enter a valid amount")
    setLoading(true)
    try {
      await api("/finance/expenses", {
        method: "POST",
        body: JSON.stringify({
          category,
          amount_ugx: amountNum,
          date: when,
          description: description || null,
        }),
      })
      toast.success("Expense recorded")
      setAmount("")
      setDescription("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== undefined ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : trigger === undefined && openProp === undefined ? (
        <DialogTrigger asChild>
          <Button size="sm">
            <Plus className="size-4" /> Record expense
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record expense</DialogTitle>
          <DialogDescription>
            Feeds, vet medicine, labor, transport — it lands on the report instantly.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Category</Label>
              <NativeSelect value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="feed">Feed</option>
                <option value="vet_meds">Vet & Meds</option>
                <option value="labor">Labor</option>
                <option value="transport">Transport</option>
                <option value="other">Other</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label>Amount (UGX)</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Date</Label>
            <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Description (optional)</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
