import { NextResponse } from "next/server"
import { and, gte, lte, sql } from "drizzle-orm"

import { db } from "@/server/db"
import { births, deaths, sales } from "@/server/schema"
import { requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const monthExpr = (col: unknown) => sql<string>`to_char(${col}, 'YYYY-MM')`

/** Births, deaths and sales counts by month — simple, meaningful reports. */
export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const months = Math.min(Number(new URL(req.url).searchParams.get("months") ?? 6), 24)
  const today = new Date().toISOString().slice(0, 10)
  const from = defaultFrom(today, months)

  const countByMonth = async (
    table: typeof births | typeof deaths | typeof sales,
    dateCol: unknown
  ) => {
    const rows = await db
      .select({ month: monthExpr(dateCol), n: sql<number>`count(*)::int` })
      .from(table)
      .where(and(gte(dateCol as never, from), lte(dateCol as never, today)))
      .groupBy(monthExpr(dateCol))
      .orderBy(monthExpr(dateCol))
    return rows.map((r) => ({ month: r.month, count: r.n }))
  }

  return NextResponse.json({
    births: await countByMonth(births, births.date),
    deaths: await countByMonth(deaths, deaths.date),
    sales: await countByMonth(sales, sales.date),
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
