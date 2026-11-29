import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"

import { db } from "@/server/db"
import { expenses } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { expenseOut } from "@/server/serializers"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [expense] = await db.select().from(expenses).where(eq(expenses.id, Number(id))).limit(1)
  if (!expense) return jsonError(404, "Expense not found")
  const [updated] = await db
    .update(expenses)
    .set({ voided: true })
    .where(eq(expenses.id, expense.id))
    .returning()
  return NextResponse.json(expenseOut(updated))
}
