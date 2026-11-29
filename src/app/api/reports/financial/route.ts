import { NextResponse } from "next/server"
import { and, eq, gte, lte, sql } from "drizzle-orm"

import { db } from "@/server/db"
import { expenses, purchases, sales } from "@/server/schema"
import { requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const MONTHS_BACK = 6

const monthExpr = (col: unknown) => sql<string>`to_char(${col}, 'YYYY-MM')`

/** Revenue from sales vs expenses (incl. purchases) — owner & manager only. */
export async function GET(req: Request) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error

  const url = new URL(req.url)
  const monthsParam = Number(url.searchParams.get("months") ?? MONTHS_BACK)
  const toDate = url.searchParams.get("to_date") || new Date().toISOString().slice(0, 10)
  const fromDate = url.searchParams.get("from_date") || defaultFrom(toDate, monthsParam)

  const [revenueRow] = await db
    .select({ total: sql<number>`coalesce(sum(${sales.priceUgx}), 0)::int` })
    .from(sales)
    .where(and(eq(sales.voided, false), gte(sales.date, fromDate), lte(sales.date, toDate)))
  const [expensesRow] = await db
    .select({ total: sql<number>`coalesce(sum(${expenses.amountUgx}), 0)::int` })
    .from(expenses)
    .where(and(eq(expenses.voided, false), gte(expenses.date, fromDate), lte(expenses.date, toDate)))
  const [purchasesRow] = await db
    .select({ total: sql<number>`coalesce(sum(${purchases.priceUgx}), 0)::int` })
    .from(purchases)
    .where(and(gte(purchases.date, fromDate), lte(purchases.date, toDate)))

  const revenue = revenueRow?.total ?? 0
  const expenseTotal = expensesRow?.total ?? 0
  const purchaseTotal = purchasesRow?.total ?? 0

  // continuous month keys
  const monthly: { month: string; revenue: number; expenses: number }[] = []
  const [fy, fm] = fromDate.split("-").map(Number)
  const [ty, tm] = toDate.split("-").map(Number)
  let y = fy
  let m = fm
  while (y * 12 + m <= ty * 12 + tm) {
    monthly.push({ month: `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`, revenue: 0, expenses: 0 })
    m += 1
    if (m === 13) {
      m = 1
      y += 1
    }
  }

  const revByMonth = await db
    .select({ month: monthExpr(sales.date), total: sql<number>`coalesce(sum(${sales.priceUgx}), 0)::int` })
    .from(sales)
    .where(and(eq(sales.voided, false), gte(sales.date, fromDate), lte(sales.date, toDate)))
    .groupBy(monthExpr(sales.date))
  for (const r of revByMonth) {
    const point = monthly.find((p) => p.month === r.month)
    if (point) point.revenue = r.total
  }
  const expByMonth = await db
    .select({ month: monthExpr(expenses.date), total: sql<number>`coalesce(sum(${expenses.amountUgx}), 0)::int` })
    .from(expenses)
    .where(and(eq(expenses.voided, false), gte(expenses.date, fromDate), lte(expenses.date, toDate)))
    .groupBy(monthExpr(expenses.date))
  for (const r of expByMonth) {
    const point = monthly.find((p) => p.month === r.month)
    if (point) point.expenses = r.total
  }

  return NextResponse.json({
    from_date: fromDate,
    to_date: toDate,
    revenue_ugx: revenue,
    expenses_ugx: expenseTotal,
    purchases_ugx: purchaseTotal,
    net_ugx: revenue - expenseTotal - purchaseTotal,
    monthly,
  })
}

function defaultFrom(to: string, months: number): string {
  let [y, m] = to.split("-").map(Number)
  m -= months
  while (m <= 0) {
    m += 12
    y -= 1
  }
  return `${y}-${String(m).padStart(2, "0")}-01`
}
