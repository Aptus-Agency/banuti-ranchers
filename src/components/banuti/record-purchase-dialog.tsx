"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { api, serverTodayISO } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { HerdSelect, type HerdOption } from "@/components/banuti/pickers"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"

/** Record a purchase — the animal is auto-registered into the chosen main herd. */
export function RecordPurchaseDialog({
  open: openProp,
  onOpenChange,
  onDone,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onDone?: () => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    else setInternalOpen(next)
  }

  const { data: herds } = useApi<HerdOption[]>("/herds")

  const [tag, setTag] = useState("")
  const [breed, setBreed] = useState("")
  const [sex, setSex] = useState("F")
  const [seller, setSeller] = useState("")
  const [price, setPrice] = useState("")
  const [herdId, setHerdId] = useState("")
  const [when, setWhen] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    if (!tag) return toast.error("Enter the animal's tag")
    if (!breed) return toast.error("Enter the breed")
    if (!seller) return toast.error("Seller is required")
    const priceNum = Number(price)
    if (!priceNum || priceNum <= 0) return toast.error("Enter a valid price")
    if (!herdId) return toast.error("Choose the destination herd")
    setLoading(true)
    try {
      await api("/finance/purchases", {
        method: "POST",
        body: JSON.stringify({
          animal_tag: tag,
          breed,
          sex,
          seller,
          price_ugx: priceNum,
          date: when,
          herd_id: Number(herdId),
        }),
      })
      toast.success(`Purchase recorded — ${tag} auto-registered in its new herd`)
      setTag("")
      setBreed("")
      setSeller("")
      setPrice("")
      setHerdId("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record purchase")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record a purchase</DialogTitle>
          <DialogDescription>
            A newly bought animal starts in the main herd it's assigned to — main-herd mixing
            rules still apply afterwards.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Animal tag</Label>
              <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. ASWA-070" />
            </div>
            <div className="grid gap-1.5">
              <Label>Breed</Label>
              <Input value={breed} onChange={(e) => setBreed(e.target.value)} placeholder="e.g. Boran" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Sex</Label>
              <NativeSelect value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="F">Female</option>
                <option value="M">Male</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label>Price (UGX)</Label>
              <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Seller</Label>
            <Input value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="e.g. Gulu Cattle Market" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Join main herd</Label>
              <HerdSelect
                value={herdId}
                onChange={setHerdId}
                herds={herds ?? []}
                types={["MAIN"]}
                placeholder="Select main herd…"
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
            {loading ? "Recording…" : "Record purchase"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
