"use client"

import { useEffect, useState } from "react"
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
import { Textarea } from "@/components/ui/textarea"

type HerdOption = { id: number; name: string; type: string }

/** Record a movement — MAIN→MAIN is rejected by the API and shown as an error toast. */
export function MoveAnimalDialog({
  animalId,
  animalTag,
  currentHerdId,
  herds,
  onDone,
  trigger,
}: {
  animalId: number
  animalTag: string
  currentHerdId: number | null
  herds: HerdOption[]
  onDone: () => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [toHerd, setToHerd] = useState<string>('')
  const [when, setWhen] = useState("")
  const [reason, setReason] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    if (!toHerd) return toast.error("Choose the destination herd")
    setLoading(true)
    try {
      await api("/movements", {
        method: "POST",
        body: JSON.stringify({
          animal_id: animalId,
          to_herd_id: Number(toHerd),
          moved_at: when,
          reason: reason || null,
        }),
      })
      toast.success(`${animalTag} moved — records adjusted automatically`)
      setOpen(false)
      setToHerd("")
      setReason("")
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Move failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Move {animalTag}</DialogTitle>
          <DialogDescription>
            Cows never cross between main herds — such a move is blocked by the system.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Destination herd</Label>
            <NativeSelect value={toHerd} onChange={(e) => setToHerd(e.target.value)}>
              <option value="">Select herd…</option>
              {herds
                .filter((h) => h.id !== currentHerdId)
                .map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} {h.type === "TEMPORARY" ? "(temporary)" : ""}
                  </option>
                ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label>Date</Label>
            <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Reason (optional)</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. thinning for sale" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? "Recording…" : "Record movement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Open a health case — moves the animal to SickBay with a 4-day clearance deadline. */
export function MarkSickDialog({
  animalId,
  animalTag,
  onDone,
  trigger,
}: {
  animalId: number
  animalTag: string
  onDone: () => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [diagnosis, setDiagnosis] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    setLoading(true)
    try {
      await api("/health", {
        method: "POST",
        body: JSON.stringify({
          animal_id: animalId,
          diagnosis: diagnosis || null,
          sickbay_in_at: when,
        }),
      })
      toast.success(`${animalTag} is in the SickBay — 4-day clearance clock started`)
      setOpen(false)
      setDiagnosis("")
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to open case")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send {animalTag} to SickBay</DialogTitle>
          <DialogDescription>
            The animal gets a 4-day clearance deadline. Past that, the system flags it for sale or specialized care.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Preliminary diagnosis (optional)</Label>
            <Input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. not feeding" />
          </div>
          <div className="grid gap-1.5">
            <Label>Date in</Label>
            <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? "Recording…" : "Open case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Record a sale — animal leaves the counts, revenue posts automatically. */
export function SellAnimalDialog({
  animalId,
  animalTag,
  onDone,
  trigger,
}: {
  animalId: number
  animalTag: string
  onDone: () => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [buyer, setBuyer] = useState("")
  const [price, setPrice] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    if (!buyer) return toast.error("Buyer is required")
    const priceNum = Number(price)
    if (!priceNum || priceNum <= 0) return toast.error("Enter a valid price")
    setLoading(true)
    try {
      await api("/finance/sales", {
        method: "POST",
        body: JSON.stringify({
          animal_id: animalId,
          buyer,
          price_ugx: priceNum,
          date: when,
        }),
      })
      toast.success(`Sale recorded — ${formatPrice(priceNum)} UGX revenue captured`)
      setOpen(false)
      setBuyer("")
      setPrice("")
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sale failed")
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (p: string | number) => new Intl.NumberFormat("en-UG").format(Number(p))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sell {animalTag}</DialogTitle>
          <DialogDescription>
            The animal leaves all herd counts and moves to the revenue report automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Buyer</Label>
            <Input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder="e.g. Acholi Abattoir" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Price (UGX)</Label>
              <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="2000000" />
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
            {loading ? "Recording…" : "Record sale"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Record a death. */
export function DeathDialog({
  animalId,
  animalTag,
  onDone,
  trigger,
}: {
  animalId: number
  animalTag: string
  onDone: () => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [when, setWhen] = useState("")
  const [cause, setCause] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    setLoading(true)
    try {
      await api(`/animals/${animalId}/death`, {
        method: "POST",
        body: JSON.stringify({ date: when, cause: cause || null }),
      })
      toast.success(`Death recorded for ${animalTag}`)
      setOpen(false)
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record death — {animalTag}</DialogTitle>
          <DialogDescription>
            The animal is removed from all counts and added to the mortality report.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Date</Label>
            <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Cause (optional)</Label>
            <Textarea value={cause} onChange={(e) => setCause(e.target.value)} placeholder="e.g. East Coast Fever" rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="destructive" onClick={submit} disabled={loading}>
            {loading ? "Recording…" : "Record death"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
