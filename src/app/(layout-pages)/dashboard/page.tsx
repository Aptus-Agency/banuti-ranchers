"use client"

import Link from "next/link"
import {
  ArrowRight,
  Baby,
  Banknote,
  HeartPulse,
  Receipt,
  Scale,
  Sprout,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { formatUGX } from "@/lib/api"
import { useApi } from "@/hooks/use-api"
import { useAuth } from "@/store/auth.store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { SeverityBadge } from "@/components/banuti/page-header"

type AlertOut = {
  id: number
  type: string
  severity: string
  message: string
  raised_at: string
  status: string
  animal_tag?: string | null
  herd_name?: string | null
}

type HealthCaseOut = {
  id: number
  animal_tag: string | null
  diagnosis: string | null
  sickbay_in_at: string
  clearance_due_at: string
  outcome: string | null
}

type HerdCount = { herd_id: number; name: string; type: string; count: number }

type Dashboard = {
  total_active: number
  total_sold: number
  total_deceased: number
  revenue_ugx: number
  expenses_ugx: number
  net_ugx: number
  herd_counts: HerdCount[]
  open_alerts: number
  sickbay_in: number
  sickbay_overdue: number
}

type FinancialReport = { monthly: { month: string; revenue: number; expenses: number }[] }

type Movement = {
  id: number
  animal_tag: string | null
  from_herd_name: string | null
  to_herd_name: string | null
  moved_at: string
  reason: string | null
}

/** Stat card — icon on top, value and label stacked in a column below. */
function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  danger,
}: {
  label: string
  value: string | number
  sub: string
  icon: LucideIcon
  danger?: boolean
}) {
  return (
    <Card className="rounded-xl">
      <CardContent className="flex flex-col items-start gap-3 p-5">
        <div
          className={
            "flex size-11 shrink-0 items-center justify-center rounded-lg border " +
            (danger
              ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
              : "border-border bg-muted/50 text-muted-foreground")
          }
        >
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-2xl font-semibold leading-tight">{value}</p>
          <p className="text-xs text-muted-foreground">
            {label} · {sub}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const role = useAuth((s) => s.user?.role)
  const showMoney = role === "owner" || role === "manager"

  const { data: dash, loading } = useApi<Dashboard>("/dashboard")
  const { data: openAlerts } = useApi<AlertOut[]>("/alerts?status=OPEN")
  const { data: cases } = useApi<HealthCaseOut[]>("/health?open_only=true")
  const { data: movements } = useApi<Movement[]>("/movements?limit=50")
  const { data: fin } = useApi<FinancialReport | null>(showMoney ? "/reports/financial" : null)

  const chartData =
    fin?.monthly?.map((m) => ({
      month: m.month.slice(2),
      revenue: m.revenue,
      expenses: m.expenses,
    })) ?? []

  const mainHerds = dash?.herd_counts.filter((h) => h.type === "MAIN") ?? []
  const tempHerds = dash?.herd_counts.filter((h) => h.type === "TEMPORARY") ?? []

  const herdCount = (name: string) =>
    dash?.herd_counts.find((h) => h.name === name)?.count ?? 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Good view of the whole herd</h1>
        <p className="text-sm text-muted-foreground">
          Aswa Ranch at a glance — updated automatically as the team records events.
        </p>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {loading && !dash ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)
        ) : (
          <>
            <StatCard
              label="Live cattle"
              value={dash?.total_active ?? 0}
              sub={`across ${dash?.herd_counts.length ?? 0} herds`}
              icon={Scale}
            />
            <StatCard
              label="In SickBay"
              value={dash?.sickbay_in ?? 0}
              sub={dash?.sickbay_overdue ? `${dash.sickbay_overdue} past 4-day limit` : "all within limits"}
              icon={Stethoscope}
              danger={!!dash?.sickbay_overdue}
            />
            <StatCard
              label="Maternity Ward"
              value={herdCount("Maternity Ward")}
              sub="cows close to calving"
              icon={Baby}
            />
            <StatCard
              label="Nursery"
              value={herdCount("Nursery")}
              sub="young calves"
              icon={Sprout}
            />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Herd strength */}
        <Card className="rounded-xl lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Herd strength</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {mainHerds.map((h) => (
                <Link
                  key={h.herd_id}
                  href={`/herds/${h.herd_id}`}
                  className="rounded-lg border bg-card p-3 transition-colors hover:border-primary/50"
                >
                  <p className="text-2xl font-semibold">{h.count}</p>
                  <p className="text-xs text-muted-foreground">{h.name}</p>
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 border-t pt-3">
              {tempHerds.map((h) => (
                <Link
                  key={h.herd_id}
                  href={`/herds/${h.herd_id}`}
                  className="flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs hover:border-primary/50"
                >
                  <Users className="size-3 text-muted-foreground" />
                  {h.name}: <span className="font-semibold">{h.count}</span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* SickBay countdown */}
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <HeartPulse className="size-4 text-red-500" /> SickBay board
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(cases ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">SickBay is empty.</p>
            )}
            {(cases ?? []).slice(0, 4).map((c) => {
              const days = Math.floor((Date.now() - new Date(c.sickbay_in_at).getTime()) / 86_400_000)
              const overdue = new Date(c.clearance_due_at).getTime() < Date.now()
              return (
                <div
                  key={c.id}
                  className={
                    "flex items-center justify-between rounded-lg border p-2.5 " +
                    (overdue ? "border-red-500/40 bg-red-500/10" : "border-border bg-card")
                  }
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.animal_tag}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.diagnosis || "undiagnosed"}
                    </p>
                  </div>
                  <span
                    className={
                      "shrink-0 text-sm font-semibold " +
                      (overdue ? "text-red-600 dark:text-red-400" : "text-muted-foreground")
                    }
                  >
                    day {days}
                    {overdue && " ⚠"}
                  </span>
                </div>
              )
            })}
            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href="/sickbay">
                Full SickBay board <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Revenue & expenses — after the herd strength view, for owner & manager */}
      {showMoney && (
        <div className="grid gap-4 md:grid-cols-2">
          <StatCard
            label="Revenue this month"
            value={formatUGX(dash?.revenue_ugx ?? 0) + " UGX"}
            sub={`net ${formatUGX(dash?.net_ugx ?? 0)} UGX`}
            icon={Banknote}
          />
          <StatCard
            label="Expenses this month"
            value={formatUGX(dash?.expenses_ugx ?? 0) + " UGX"}
            sub="feed, meds, labor & more"
            icon={Receipt}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Open alerts */}
        <Card className="rounded-xl lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Anomalies — act before value is lost</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {openAlerts?.length === 0 && (
              <p className="text-sm text-muted-foreground">No open alerts. All good.</p>
            )}
            {(openAlerts ?? []).slice(0, 4).map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3">
                <SeverityBadge severity={a.severity} />
                <p className="flex-1 text-sm">{a.message}</p>
              </div>
            ))}
            {(openAlerts?.length ?? 0) > 4 && (
              <Button asChild variant="ghost" size="sm" className="w-full">
                <Link href="/alerts">
                  View all {openAlerts?.length} alerts <ArrowRight className="size-4" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Revenue vs expenses */}
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {showMoney ? "Revenue vs expenses" : "Sold to date"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {showMoney ? (
              chartData.length > 0 ? (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="month" fontSize={11} stroke="currentColor" opacity={0.5} />
                      <YAxis fontSize={10} stroke="currentColor" opacity={0.5} />
                      <Tooltip
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="url(#rev)" strokeWidth={2} />
                      <Area type="monotone" dataKey="expenses" stroke="#f43f5e" fill="url(#exp)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Skeleton className="h-44" />
              )
            ) : (
              <div>
                <p className="text-3xl font-semibold">{dash?.total_sold ?? 0}</p>
                <p className="text-xs text-muted-foreground">animals sold</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Movement log — full audit trail, same view as the reports page */}
      <Card className="rounded-xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Movement log — full audit trail ({movements?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {movements && movements.length > 0 ? (
            <div className="max-h-80 overflow-y-auto rounded-lg border">
              <div className="grid grid-cols-4 gap-3 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground">
                <span>Date</span>
                <span>Animal</span>
                <span>Movement</span>
                <span>Reason</span>
              </div>
              {movements.map((m) => (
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
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No movements recorded yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
