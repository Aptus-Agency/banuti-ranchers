"use client"

import Link from "next/link"
import { toast } from "sonner"
import { RefreshCw, Check } from "lucide-react"

import { useApi } from "@/hooks/use-api"
import { useInvalidateAfter } from "@/lib/invalidation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader, SeverityBadge } from "@/components/banuti/page-header"
import { canResolveAlerts, useAuth } from "@/store/auth.store"
import { api, formatDate } from "@/lib/api"

type Alert = {
  id: number
  type: string
  severity: string
  message: string
  raised_at: string
  created_at: string | null
  status: string
  animal_id: number | null
  animal_tag: string | null
  herd_name: string | null
}

const TYPE_LABELS: Record<string, string> = {
  sickbay_overdue: "SickBay overdue",
  count_mismatch: "Count mismatch",
  sale_block_stale: "Sale Block stale",
  high_mortality: "High mortality",
  low_sale_price: "Low sale price",
}

export default function AlertsPage() {
  const role = useAuth((s) => s.user?.role)
  const { data: alerts, loading } = useApi<Alert[]>("/alerts")
  const invalidateAfter = useInvalidateAfter()

  const open = (alerts ?? []).filter((a) => a.status === "OPEN")
  const resolved = (alerts ?? []).filter((a) => a.status === "RESOLVED")

  async function scan() {
    try {
      const res = await api<{ new_alerts: number }>("/alerts/scan", { method: "POST" })
      toast.success(`Scan complete — ${res.new_alerts} new alert(s)`)
      await invalidateAfter("scan")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Scan failed")
    }
  }

  async function resolve(id: number) {
    try {
      await api(`/alerts/${id}/resolve`, { method: "POST" })
      toast.success("Alert resolved")
      await invalidateAfter("scan")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resolve")
    }
  }

  return (
    <div>
      <PageHeader
        title="Alerts"
        description="Anomalies the system caught on its own: sickbay stays past 4 days, count mismatches, mortality spikes, suspicious prices."
      >
        <Button variant="outline" size="sm" onClick={scan}>
          <RefreshCw className="size-4" /> Run scan now
        </Button>
      </PageHeader>

      <div className="space-y-3">
        {loading && !alerts
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
          : open.length === 0 && (
              <p className="text-sm text-muted-foreground">No open alerts — everything within limits.</p>
            )}
        {open.map((a) => (
          <Card key={a.id} className="rounded-xl">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <SeverityBadge severity={a.severity} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-medium">{TYPE_LABELS[a.type] ?? a.type}</span>
                  {a.animal_id && (
                    <Link href={`/animals/${a.animal_id}`} className="ml-2 text-primary hover:underline">
                      {a.animal_tag}
                    </Link>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{a.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Created {a.created_at ? new Date(a.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : formatDate(a.raised_at)}
                  {a.raised_at.slice(0, 10) !== (a.created_at ?? a.raised_at).slice(0, 10) &&
                    ` · event date ${formatDate(a.raised_at)}`}
                </p>
              </div>
              {canResolveAlerts(role) && (
                <Button size="sm" variant="outline" onClick={() => resolve(a.id)}>
                  <Check className="size-4" /> Resolve
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {resolved.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Resolved</h2>
          <div className="space-y-2">
            {resolved.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border px-4 py-2.5 text-sm opacity-60">
                <SeverityBadge severity={a.severity} />
                <span className="flex-1 truncate">{a.message}</span>
                <span className="text-xs text-muted-foreground">
                  Created {a.created_at ? new Date(a.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : formatDate(a.raised_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
