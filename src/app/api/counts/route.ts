import { NextResponse } from "next/server"
import { and, desc, eq } from "drizzle-orm"

import { db } from "@/server/db"
import { dailyCounts } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { scanAnomalies } from "@/server/anomalies"
import { getHerd } from "@/server/rules"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const rows = await db.select().from(dailyCounts).orderBy(desc(dailyCounts.date))
  return NextResponse.json(
    rows.map((c) => ({
      id: c.id,
      herd_id: c.herdId,
      date: c.date,
      count: c.count,
      recorded_by: c.recordedBy,
    }))
  )
}

export async function POST(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { herd_id, date, count } = body ?? {}
  if (!herd_id || !date || count === undefined || count < 0) {
    return jsonError(422, "Invalid input — check the form")
  }
  const herd = await getHerd(Number(herd_id))
  if (!herd) return jsonError(404, `Herd ${herd_id} not found`)

  const [existing] = await db
    .select()
    .from(dailyCounts)
    .where(and(eq(dailyCounts.herdId, Number(herd_id)), eq(dailyCounts.date, date)))
    .limit(1)

  let row: typeof dailyCounts.$inferSelect
  if (existing) {
    ;[row] = await db
      .update(dailyCounts)
      .set({ count: Number(count), recordedBy: auth.user.id })
      .where(eq(dailyCounts.id, existing.id))
      .returning()
  } else {
    ;[row] = await db
      .insert(dailyCounts)
      .values({
        herdId: Number(herd_id),
        date,
        count: Number(count),
        recordedBy: auth.user.id,
      })
      .returning()
  }

  // anomaly scan runs immediately so count mismatches surface at once
  await scanAnomalies()

  return NextResponse.json(
    { id: row.id, herd_id: row.herdId, date: row.date, count: row.count, recorded_by: row.recordedBy },
    { status: 201 }
  )
}
