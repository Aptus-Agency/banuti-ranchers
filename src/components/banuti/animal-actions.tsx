"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { api, serverTodayISO } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { AnimalSelect, type AnimalLite, type HerdOption } from "@/components/banuti/pickers"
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

/**
 * All action dialogs support two modes:
 *  1. context mode — pass `trigger` + `animalId` (from a table row); no picker shown.
 *  2. controlled mode — pass `open` + `onOpenChange` (header Actions menu);
 *     without an animalId an animal picker is shown instead.
 */

type ControlledProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function useDialogOpen(openProp?: boolean, onOpenChange?: (o: boolean) => void) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    else setInternalOpen(next)
  }
  return { open, setOpen }
}

/** Record a movement — MAIN→MAIN is rejected by the API and shown as an error toast. */
export function MoveAnimalDialog({
  open: openProp,
  onOpenChange,
  trigger,
  animalId,
  animalTag,
  currentHerdId,
  herds: herdsProp,
  onDone,
}: ControlledProps & {
  trigger?: React.ReactNode
  animalId?: number
  animalTag?: string
  currentHerdId?: number | null
  herds?: HerdOption[]
  onDone?: () => void
}) {
  const { open, setOpen } = useDialogOpen(openProp, onOpenChange)
  const { data: herdsData } = useApi<HerdOption[]>("/herds")
  const { data: animalsData } = useApi<AnimalLite[]>("/animals?live_only=true")

  const [pickedId, setPickedId] = useState("")
  const [toHerd, setToHerd] = useState("")
  const [when, setWhen] = useState("")
  const [reason, setReason] = useState("")
  const [loading, setLoading] = useState(false)

  const hasContext = animalId !== undefined
  const picked = (animalsData ?? []).find((a) => a.id === Number(pickedId))
  const effectiveId = hasContext ? animalId : Number(pickedId)
  const effectiveTag = hasContext ? animalTag : picked?.tag_no
  const effectiveHerdId = hasContext ? currentHerdId ?? null : picked?.current_herd_id ?? null

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  const herdOptions = herdsProp ?? herdsData ?? []

  async function submit() {
    if (!effectiveId) return toast.error("Choose an animal")
    if (!toHerd) return toast.error("Choose the destination herd")
    setLoading(true)
    try {
      await api("/movements", {
        method: "POST",
        body: JSON.stringify({
          animal_id: effectiveId,
          to_herd_id: Number(toHerd),
          moved_at: when,
          reason: reason || null,
        }),
      })
      toast.success(`${effectiveTag} moved — records adjusted automatically`)
      setPickedId("")
      setToHerd("")
      setReason("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Move failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Move {hasContext ? animalTag : "an animal"}</DialogTitle>
          <DialogDescription>
            Cows never cross between main herds — such a move is blocked by the system.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {!hasContext && (
            <div className="grid gap-1.5">
              <Label>Animal</Label>
              <AnimalSelect value={pickedId} onChange={setPickedId} animals={animalsData ?? []} />
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>Destination herd</Label>
            <NativeSelect value={toHerd} onChange={(e) => setToHerd(e.target.value)}>
              <option value="">Select herd…</option>
              {herdOptions
                .filter((h) => h.id !== effectiveHerdId)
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
  open: openProp,
  onOpenChange,
  trigger,
  animalId,
  animalTag,
  onDone,
}: ControlledProps & {
  trigger?: React.ReactNode
  animalId?: number
  animalTag?: string
  onDone?: () => void
}) {
  const { open, setOpen } = useDialogOpen(openProp, onOpenChange)
  const { data: animalsData } = useApi<AnimalLite[]>("/animals?live_only=true")

  const [pickedId, setPickedId] = useState("")
  const [diagnosis, setDiagnosis] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  const hasContext = animalId !== undefined
  const picked = (animalsData ?? []).find((a) => a.id === Number(pickedId))
  const effectiveId = hasContext ? animalId : Number(pickedId)
  const effectiveTag = hasContext ? animalTag : picked?.tag_no

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    if (!effectiveId) return toast.error("Choose an animal")
    setLoading(true)
    try {
      await api("/health", {
        method: "POST",
        body: JSON.stringify({
          animal_id: effectiveId,
          diagnosis: diagnosis || null,
          sickbay_in_at: when,
        }),
      })
      toast.success(`${effectiveTag} is in the SickBay — 4-day clearance clock started`)
      setPickedId("")
      setDiagnosis("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to open case")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send {hasContext ? animalTag : "an animal"} to SickBay</DialogTitle>
          <DialogDescription>
            The animal gets a 4-day clearance deadline. Past that, the system flags it for sale or specialized care.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {!hasContext && (
            <div className="grid gap-1.5">
              <Label>Animal</Label>
              <AnimalSelect
                value={pickedId}
                onChange={setPickedId}
                animals={animalsData ?? []}
                statuses={["ACTIVE"]}
                placeholder="Select animal (active only)…"
              />
            </div>
          )}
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
  open: openProp,
  onOpenChange,
  trigger,
  animalId,
  animalTag,
  onDone,
}: ControlledProps & {
  trigger?: React.ReactNode
  animalId?: number
  animalTag?: string
  onDone?: () => void
}) {
  const { open, setOpen } = useDialogOpen(openProp, onOpenChange)
  const { data: animalsData } = useApi<AnimalLite[]>("/animals?live_only=true")

  const [pickedId, setPickedId] = useState("")
  const [buyer, setBuyer] = useState("")
  const [price, setPrice] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  const hasContext = animalId !== undefined
  const picked = (animalsData ?? []).find((a) => a.id === Number(pickedId))
  const effectiveId = hasContext ? animalId : Number(pickedId)
  const effectiveTag = hasContext ? animalTag : picked?.tag_no

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  const formatPrice = (p: string | number) => new Intl.NumberFormat("en-UG").format(Number(p))

  async function submit() {
    if (!effectiveId) return toast.error("Choose an animal")
    if (!buyer) return toast.error("Buyer is required")
    const priceNum = Number(price)
    if (!priceNum || priceNum <= 0) return toast.error("Enter a valid price")
    setLoading(true)
    try {
      await api("/finance/sales", {
        method: "POST",
        body: JSON.stringify({
          animal_id: effectiveId,
          buyer,
          price_ugx: priceNum,
          date: when,
        }),
      })
      toast.success(`Sale recorded — ${formatPrice(priceNum)} UGX revenue captured`)
      setPickedId("")
      setBuyer("")
      setPrice("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sale failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sell {hasContext ? animalTag : "an animal"}</DialogTitle>
          <DialogDescription>
            The animal leaves all herd counts and moves to the revenue report automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {!hasContext && (
            <div className="grid gap-1.5">
              <Label>Animal</Label>
              <AnimalSelect
                value={pickedId}
                onChange={setPickedId}
                animals={animalsData ?? []}
                statuses={["ACTIVE", "FOR_SALE"]}
                placeholder="Select animal (active / for sale)…"
              />
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>Buyer</Label>
            <Input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder="e.g. Acholi Abattoir" />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
  open: openProp,
  onOpenChange,
  trigger,
  animalId,
  animalTag,
  onDone,
}: ControlledProps & {
  trigger?: React.ReactNode
  animalId?: number
  animalTag?: string
  onDone?: () => void
}) {
  const { open, setOpen } = useDialogOpen(openProp, onOpenChange)
  const { data: animalsData } = useApi<AnimalLite[]>("/animals?live_only=true")

  const [pickedId, setPickedId] = useState("")
  const [when, setWhen] = useState("")
  const [cause, setCause] = useState("")
  const [loading, setLoading] = useState(false)

  const hasContext = animalId !== undefined
  const picked = (animalsData ?? []).find((a) => a.id === Number(pickedId))
  const effectiveId = hasContext ? animalId : Number(pickedId)
  const effectiveTag = hasContext ? animalTag : picked?.tag_no

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    if (!effectiveId) return toast.error("Choose an animal")
    setLoading(true)
    try {
      await api(`/animals/${effectiveId}/death`, {
        method: "POST",
        body: JSON.stringify({ date: when, cause: cause || null }),
      })
      toast.success(`Death recorded for ${effectiveTag}`)
      setPickedId("")
      setCause("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Record death {hasContext ? `— ${animalTag}` : ""}
          </DialogTitle>
          <DialogDescription>
            The animal is removed from all counts and added to the mortality report.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {!hasContext && (
            <div className="grid gap-1.5">
              <Label>Animal</Label>
              <AnimalSelect
                value={pickedId}
                onChange={setPickedId}
                animals={animalsData ?? []}
                statuses={["ACTIVE", "FOR_SALE", "IN_SICKBAY"]}
                placeholder="Select animal…"
              />
            </div>
          )}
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
