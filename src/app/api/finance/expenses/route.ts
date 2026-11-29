import { NextResponse } from "next/server"
import { desc, eq } from "drizzle-orm"

import { db } from "@/server/db"
import { expenses, herds } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { expenseOut } from "@/server/serializers"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const CATEGORIES = ["FEED", "VET_MEDS", "LABOR", "TRANSPORT", "OTHER"]

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const rows = await db.select().from(expenses).orderBy(desc(expenses.date))
  return NextResponse.json(rows.map(expenseOut))
}

export async function POST(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { category, amount_ugx, date } = body ?? {}
  if (!category || !amount_ugx || !date || amount_ugx <= 0) {
    return jsonError(422, "Invalid input — check the form")
  }
  const categoryDb = String(category).toUpperCase()
  if (!CATEGORIES.includes(categoryDb)) return jsonError(422, "Invalid input — check the form")

  if (body.herd_id) {
    const [herd] = await db.select().from(herds).where(eq(herds.id, Number(body.herd_id))).limit(1)
    if (!herd) return jsonError(404, `Herd ${body.herd_id} not found`)
  }

  const [created] = await db
    .insert(expenses)
    .values({
      clientUuid: body.client_uuid || crypto.randomUUID(),
      category: categoryDb,
      amountUgx: Number(amount_ugx),
      date,
      description: body.description || null,
      herdId: body.herd_id ? Number(body.herd_id) : null,
      recordedBy: auth.user.id,
    })
    .returning()
  return NextResponse.json(expenseOut(created), { status: 201 })
}
