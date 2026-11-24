"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, Search } from "lucide-react"
import { toast } from "sonner"

import { useApi } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader, StatusBadge } from "@/components/banuti/page-header"
import { DeathDialog, MarkSickDialog, MoveAnimalDialog, SellAnimalDialog } from "@/components/banuti/animal-actions"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  canManageHealth,
  canRecordMovement,
  canRecordSales,
  useAuth,
} from "@/store/auth.store"
import { api, todayISO } from "@/lib/api"

type Herd = { id: number; name: string; type: string; animal_count: number }
type Animal = {
  id: number
  tag_no: string
  breed: string
  sex: string
  purpose: string
  status: string
  current_herd_id: number | null
  current_herd_name: string | null
}

export default function AnimalsPage() {
  const role = useAuth((s) => s.user?.role)
  const { data: herds } = useApi<Herd[]>("/herds")
  const [search, setSearch] = useState("")
  const [herdFilter, setHerdFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const { data: animals, loading, refresh } = useApi<Animal[]>("/animals?live_only=true")

  const filtered = useMemo(
    () =>
      (animals ?? []).filter(
        (a) =>
          (!search || a.tag_no.toLowerCase().includes(search.toLowerCase())) &&
          (!herdFilter || String(a.current_herd_id) === herdFilter) &&
          (!statusFilter || a.status === statusFilter)
      ),
    [animals, search, herdFilter, statusFilter]
  )

  async function recordCount() {
    if (!herdFilter) return toast.error("Pick a herd first")
    const herdName = herds?.find((h) => String(h.id) === herdFilter)?.name
    const count = window.prompt(`Physical head-count in ${herdName} today:`)
    if (count === null) return
    try {
      await api("/counts", {
        method: "POST",
        body: JSON.stringify({ herd_id: Number(herdFilter), date: todayISO(), count: Number(count) }),
      })
      toast.success("Head-count saved — system compares it automatically and alerts on any mismatch")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save count")
    }
  }

  return (
    <div>
      <PageHeader title="Animals" description="Every animal in the ranch — filter by herd or search by tag.">
        <Button variant="outline" onClick={recordCount}>
          Record head-count
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tag…"
            className="w-52 pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NativeSelect className="w-44" value={herdFilter} onChange={(e) => setHerdFilter(e.target.value)}>
          <option value="">All herds</option>
          {herds?.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect className="w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="IN_SICKBAY">In SickBay</option>
          <option value="FOR_SALE">For sale</option>
          <option value="MISSING">Missing</option>
        </NativeSelect>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tag</TableHead>
              <TableHead>Breed</TableHead>
              <TableHead>Sex</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Herd</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && !animals ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <Skeleton className="h-6 w-full" />
                </TableCell>
              </TableRow>
            ) : filtered.length > 0 ? (
              filtered.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Link href={`/animals/${a.id}`} className="font-medium hover:text-primary hover:underline">
                      {a.tag_no}
                    </Link>
                  </TableCell>
                  <TableCell>{a.breed}</TableCell>
                  <TableCell>{a.sex === "F" ? "Female" : "Male"}</TableCell>
                  <TableCell className="capitalize">{a.purpose}</TableCell>
                  <TableCell>{a.current_herd_name ?? "—"}</TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {canRecordMovement(role) && a.status === "ACTIVE" && (
                        <MoveAnimalDialog
                          animalId={a.id}
                          animalTag={a.tag_no}
                          currentHerdId={a.current_herd_id}
                          herds={herds ?? []}
                          onDone={refresh}
                          trigger={
                            <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                              Move
                            </Button>
                          }
                        />
                      )}
                      {canManageHealth(role) && a.status === "ACTIVE" && (
                        <MarkSickDialog
                          animalId={a.id}
                          animalTag={a.tag_no}
                          onDone={refresh}
                          trigger={
                            <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                              Sick
                            </Button>
                          }
                        />
                      )}
                      {canRecordSales(role) && (a.status === "FOR_SALE" || a.status === "ACTIVE") && (
                        <SellAnimalDialog
                          animalId={a.id}
                          animalTag={a.tag_no}
                          onDone={refresh}
                          trigger={
                            <Button size="sm" className="h-7 px-2 text-xs">
                              Sell
                            </Button>
                          }
                        />
                      )}
                      <Link href={`/animals/${a.id}`}>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                          Timeline <ArrowRight className="size-3" />
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                  No animals match the filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {role && ["owner", "manager"].includes(role) && (
        <p className="mt-3 text-xs text-muted-foreground">
          Owner and manager also have full permissions to void/correct any record — ask on the finance and
          alerts pages.
        </p>
      )}
    </div>
  )
}
