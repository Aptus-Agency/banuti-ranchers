"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { api, serverTodayISO } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { AnimalSelect, type AnimalLite } from "@/components/banuti/pickers"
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

/** Record a birth — the calf is auto-registered in the mother's herd and linked to her. */
export function RecordBirthDialog({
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

  const { data: animals } = useApi<AnimalLite[]>("/animals?live_only=true")

  const [motherId, setMotherId] = useState("")
  const [calfTag, setCalfTag] = useState("")
  const [calfSex, setCalfSex] = useState("F")
  const [when, setWhen] = useState("")
  const [notes, setNotes] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  // mothers are the cows currently in the Maternity Ward — that's the ranch flow:
  // move a cow close to calving into the Maternity Ward first, then record the birth
  const mothers = (animals ?? []).filter(
    (a) => a.sex === "F" && a.current_herd_name === "Maternity Ward"
  )

  async function submit() {
    if (!motherId) return toast.error("Choose the mother")
    if (!calfTag) return toast.error("Enter the calf's tag")
    setLoading(true)
    try {
      await api("/births", {
        method: "POST",
        body: JSON.stringify({
          mother_id: Number(motherId),
          calf_tag: calfTag,
          calf_sex: calfSex,
          date: when,
          notes: notes || null,
        }),
      })
      toast.success(`Birth recorded — calf ${calfTag} auto-registered in the Nursery`)
      setMotherId("")
      setCalfTag("")
      setNotes("")
      setOpen(false)
      onDone?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record birth")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record a birth</DialogTitle>
          <DialogDescription>
            The calf is auto-registered in the Nursery and linked to its mother — the mother stays
            in the Maternity Ward until you move her back.
          </DialogDescription>
        </DialogHeader>
        {mothers.length === 0 && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
            No cows in the Maternity Ward. Move a cow that is close to calving there first — Actions
            → Record movement.
          </p>
        )}
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Mother</Label>
            <AnimalSelect
              value={motherId}
              onChange={setMotherId}
              animals={mothers}
              placeholder="Select mother (Maternity Ward)…"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Calf tag</Label>
              <Input value={calfTag} onChange={(e) => setCalfTag(e.target.value)} placeholder="e.g. ASWA-060" />
            </div>
            <div className="grid gap-1.5">
              <Label>Calf sex</Label>
              <NativeSelect value={calfSex} onChange={(e) => setCalfSex(e.target.value)}>
                <option value="F">Female</option>
                <option value="M">Male</option>
              </NativeSelect>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Date</Label>
            <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Notes (optional)</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? "Recording…" : "Record birth"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
