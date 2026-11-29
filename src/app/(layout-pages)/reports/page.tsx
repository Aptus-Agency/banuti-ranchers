"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Download } from "lucide-react"

import { useApi } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PageHeader } from "@/components/banuti/page-header"
import { ReportCatalogue } from "@/components/banuti/report-catalogue"
import { Skeleton } from "@/components/ui/skeleton"
import { canSeeReports, useAuth } from "@/store/auth.store"
import { formatUGX } from "@/lib/api"

type Monthly = { month: string; revenue: number; expenses: number }
type Financial = { revenue_ugx: number; expenses_ugx: number; net_ugx: number; monthly: Monthly[] }
type CountPoint = { month: string; count: number }
type Summary = { births: CountPoint[]; deaths: CountPoint[]; sales: CountPoint[] }
type Movement = {
  id: number
  animal_tag: string | null
  from_herd_name: string | null
  to_herd_name: string | null
  moved_at: string
  reason: string | null
}

function exportCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsPage() {
  const role = useAuth((s) => s.user?.role)
  const { data: fin } = useApi<Financial | null>(canSeeReports(role) ? "/reports/financial" : null)
  const { data: summary } = useApi<Summary | null>(canSeeReports(role) ? "/reports/summary" : null)
  const { data: movements } = useApi<Movement[] | null>(canSeeReports(role) ? "/movements?limit=50" : null)

  if (!canSeeReports(role)) {
    return (
      <div>
        <PageHeader title="Reports" />
        <p className="text-sm text-muted-foreground">Reports are available to owners and the farm manager.</p>
      </div>
    )
  }

  const chartData = (fin?.monthly ?? []).map((m) => ({
    month: m.month.slice(2),
    revenue: m.revenue,
    expenses: m.expenses,
  }))

  const birthsData = (summary?.births ?? []).map((b) => ({ month: b.month.slice(2), count: b.count }))
  const mortalityData = (summary?.deaths ?? []).map((b) => ({ month: b.month.slice(2), count: b.count }))

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Simple, meaningful reports — generated from the event records automatically.">
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            exportCsv("banuti-financials.csv", [
              ["Month", "Revenue (UGX)", "Expenses (UGX)"],
              ...(fin?.monthly ?? []).map((m) => [m.month, m.revenue, m.expenses]),
            ])
          }
        >
          <Download className="size-4" /> Financials CSV
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            exportCsv("banuti-movements.csv", [
              ["Date", "Animal", "From", "To", "Reason"],
              ...(movements ?? []).map((m) => [m.moved_at, m.animal_tag ?? "", m.from_herd_name ?? "", m.to_herd_name ?? "", m.reason ?? ""]),
            ])
          }
        >
          <Download className="size-4" /> Movement log CSV
        </Button>
      </PageHeader>

      {/* Report catalogue — planned reports, showcase tiles */}
      <div>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Report catalogue — planned for the full build</h2>
        <ReportCatalogue />
      </div>

      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          Live now — simple, meaningful reports
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            Available
          </span>
        </h2>
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid gap-4 md:grid-cols-3">
            {fin ? (
              [
                { label: "Revenue", value: fin.revenue_ugx, cls: "text-emerald-600 dark:text-emerald-400" },
                { label: "Expenses", value: fin.expenses_ugx, cls: "text-red-600 dark:text-red-400" },
                { label: "Net (incl. purchases)", value: fin.net_ugx, cls: fin.net_ugx >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400" },
              ].map((k) => (
                <Card key={k.label} className="rounded-xl">
                  <CardContent className="p-5">
                    <p className={"text-2xl font-semibold " + k.cls}>
                      {formatUGX(k.value)} <span className="text-xs font-normal text-muted-foreground">UGX</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{k.label} (6 months)</p>
                  </CardContent>
                </Card>
              ))
            ) : (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
            )}
          </div>

      <Card className="rounded-xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Monthly revenue vs expenses</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" fontSize={11} stroke="currentColor" opacity={0.5} />
                  <YAxis fontSize={10} stroke="currentColor" opacity={0.5} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                  />
                  <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="Revenue" />
                  <Bar dataKey="expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Expenses" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Skeleton className="h-64" />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { title: "Births per month", data: birthsData, color: "#10b981" },
          { title: "Deaths per month (mortality)", data: mortalityData, color: "#f43f5e" },
        ].map((c) => (
          <Card key={c.title} className="rounded-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{c.title}</CardTitle>
            </CardHeader>
            <CardContent>
              {c.data.length ? (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={c.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="month" fontSize={11} stroke="currentColor" opacity={0.5} />
                      <YAxis fontSize={10} allowDecimals={false} stroke="currentColor" opacity={0.5} />
                      <Tooltip
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="count" fill={c.color} radius={[4, 4, 0, 0]} name="Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Skeleton className="h-48" />
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Movement log — full audit trail ({movements?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-80 overflow-y-auto rounded-lg border">
            <div className="grid grid-cols-4 gap-3 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground">
              <span>Date</span>
              <span>Animal</span>
              <span>Movement</span>
              <span>Reason</span>
            </div>
            {movements?.map((m) => (
              <div key={m.id} className="grid grid-cols-4 gap-3 border-b px-4 py-2 text-sm last:border-0">
                <span className="text-muted-foreground">{m.moved_at}</span>
                <span className="font-medium">{m.animal_tag}</span>
                <span>
                  {m.from_herd_name ?? "—"} → {m.to_herd_name}
                </span>
                <span className="text-muted-foreground">{m.reason ?? "—"}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  )
}
