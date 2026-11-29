import { NextResponse } from "next/server"
import { and, count, eq, gte, inArray, isNull, like, sql } from "drizzle-orm"

import { db } from "@/server/db"
import { alerts, animals, expenses, healthCases, herds, sales } from "@/server/schema"
import { requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const LIVE = ["ACTIVE", "IN_SICKBAY", "FOR_SALE", "MISSING"]

/** The one-screen view of the whole herd the owners asked for. */
export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const today = new Date().toISOString().slice(0, 10)
  const monthStart = today.slice(0, 8) + "01"
  const showMoney = ["OWNER", "MANAGER"].includes(auth.user.role)

  const [liveRow] = await db.select({ n: count() }).from(animals).where(inArray(animals.status, LIVE))
  const [soldRow] = await db.select({ n: count() }).from(animals).where(eq(animals.status, "SOLD"))
  const [deceasedRow] = await db.select({ n: count() }).from(animals).where(eq(animals.status, "DECEASED"))

  const [revenueRow] = await db
    .select({ total: sql<number>`coalesce(sum(${sales.priceUgx}), 0)::int` })
    .from(sales)
    .where(and(eq(sales.voided, false), gte(sales.date, monthStart)))
  const [expensesRow] = await db
    .select({ total: sql<number>`coalesce(sum(${expenses.amountUgx}), 0)::int` })
    .from(expenses)
    .where(and(eq(expenses.voided, false), gte(expenses.date, monthStart)))
  const revenue = revenueRow?.total ?? 0
  const expenseTotal = expensesRow?.total ?? 0

  const herdRows = await db.select().from(herds).orderBy(herds.type, herds.id)
  const herdCounts = []
  for (const h of herdRows) {
    const [row] = await db
      .select({ n: count() })
      .from(animals)
      .where(and(eq(animals.currentHerdId, h.id), inArray(animals.status, LIVE)))
    herdCounts.push({ herd_id: h.id, name: h.name, type: h.type, count: row?.n ?? 0 })
  }

  const [sickbay] = await db.select().from(herds).where(like(herds.name, "SickBay%")).limit(1)
  let sickbayIn = 0
  let sickbayOverdue = 0
  if (sickbay) {
    const [row] = await db
      .select({ n: count() })
      .from(animals)
      .where(and(eq(animals.currentHerdId, sickbay.id), eq(animals.status, "IN_SICKBAY")))
    sickbayIn = row?.n ?? 0
    const [overdueRow] = await db
      .select({ n: count() })
      .from(healthCases)
      .where(and(isNull(healthCases.sickbayOutAt), sql`${healthCases.clearanceDueAt} < ${today}`))
    sickbayOverdue = overdueRow?.n ?? 0
  }

  const [alertRow] = await db.select({ n: count() }).from(alerts).where(eq(alerts.status, "OPEN"))

  return NextResponse.json({
    total_active: liveRow?.n ?? 0,
    total_sold: soldRow?.n ?? 0,
    total_deceased: deceasedRow?.n ?? 0,
    revenue_ugx: showMoney ? revenue : 0,
    expenses_ugx: showMoney ? expenseTotal : 0,
    net_ugx: showMoney ? revenue - expenseTotal : 0,
    herd_counts: herdCounts,
    open_alerts: alertRow?.n ?? 0,
    sickbay_in: sickbayIn,
    sickbay_overdue: sickbayOverdue,
  })
}
