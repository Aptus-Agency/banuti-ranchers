"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { useApi, useInvalidate } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NativeSelect } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/banuti/page-header"
import { canManageHealth, useAuth } from "@/store/auth.store"
import { api, daysBetween, formatDate, serverTodayISO } from "@/lib/api"

type HealthCase = {
  id: number
  animal_id: number
  animal_tag: string | null
  diagnosis: string | null
  sickbay_in_at: string
  clearance_due_at: string
  sickbay_out_at: string | null
  outcome: string | null
}

function CloseCaseControls({ hc, onDone }: { hc: HealthCase; onDone: () => void }) {
  const [outcome, setOutcome] = useState("RECOVERED")
  const [loading, setLoading] = useState(false)

  async function close() {
    setLoading(true)
    try {
      await api(`/health/${hc.id}/close`, {
        method: "PATCH",
        body: JSON.stringify({ outcome, sickbay_out_at: await serverTodayISO() }),
      })
      toast.success(
        outcome === "RECOVERED"
          ? `${hc.animal_tag} returned to its main herd`
          : outcome === "SOLD"
            ? `${hc.animal_tag} marked for sale`
            : `Death recorded for ${hc.animal_tag}`
      )
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to close case")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <NativeSelect className="h-8 w-36 text-xs" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
        <option value="RECOVERED">Recovered</option>
        <option value="SOLD">Sold</option>
        <option value="DIED">Died</option>
      </NativeSelect>
      <Button size="sm" className="h-8 text-xs" onClick={close} disabled={loading}>
        {loading ? "Closing…" : "Close case"}
      </Button>
    </div>
  )
}

export default function SickBayPage() {
  const role = useAuth((s) => s.user?.role)
  const { data: cases, loading } = useApi<HealthCase[]>("/health")
  const invalidate = useInvalidate()

  // closing a case (recovered / sold / died) touches animals, counts and alerts
  const afterCaseClosed = () => invalidate("/health", "/animals", "/dashboard", "/alerts", "/herds", "/counts", "/reports", "/movements")
  const open = (cases ?? []).filter((c) => !c.sickbay_out_at)
  const closed = (cases ?? []).filter((c) => !!c.sickbay_out_at).slice(0, 10)

  return (
    <div>
      <PageHeader
        title="SickBay"
        description="Animals spend at most 4 days here — beyond that they must be sold before the value drops further, or given more specialized care."
      />

      {loading && !cases ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : open.length === 0 ? (
        <p className="text-sm text-muted-foreground">SickBay is empty — nothing under treatment.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {open.map((hc) => {
            const daysIn = daysBetween(hc.sickbay_in_at, new Date())
            const overdue = new Date(hc.clearance_due_at).getTime() < Date.now()
            return (
              <Card
                key={hc.id}
                className={
                  "rounded-xl " + (overdue ? "border-red-500/50 bg-red-500/5" : "")
                }
              >
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/animals/${hc.animal_id}`}
                        className="text-lg font-semibold hover:text-primary hover:underline"
                      >
                        {hc.animal_tag}
                      </Link>
                      <p className="text-xs text-muted-foreground">{hc.diagnosis || "Undiagnosed"}</p>
                    </div>
                    <div className="text-right">
                      <p className={"text-2xl font-bold " + (overdue ? "text-red-600 dark:text-red-400" : "")}>
                        {daysIn}
                      </p>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">days in</p>
                    </div>
                  </div>

                  <div className="rounded-lg border bg-card p-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Came in</span>
                      <span>{formatDate(hc.sickbay_in_at)}</span>
                    </div>
                    <div className="mt-1 flex justify-between">
                      <span className="text-muted-foreground">Clearance due</span>
                      <span className={overdue ? "font-semibold text-red-600 dark:text-red-400" : ""}>
                        {formatDate(hc.clearance_due_at)}
                      </span>
                    </div>
                  </div>

                  {overdue && (
                    <p className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
                      ⚠ Past the 4-day limit — sell before value drops further or provide specialized care.
                    </p>
                  )}

                  {canManageHealth(role) && <CloseCaseControls hc={hc} onDone={afterCaseClosed} />}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {closed.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Recently closed cases</h2>
          <div className="rounded-xl border">
            {closed.map((hc) => (
              <div key={hc.id} className="flex items-center justify-between border-b p-3 text-sm last:border-0">
                <span className="font-medium">{hc.animal_tag}</span>
                <span className="text-muted-foreground">{hc.diagnosis || "Undiagnosed"}</span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(hc.sickbay_in_at)} → {formatDate(hc.sickbay_out_at)}
                </span>
                <span className="rounded-full border px-2 py-0.5 text-xs capitalize">{hc.outcome}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
