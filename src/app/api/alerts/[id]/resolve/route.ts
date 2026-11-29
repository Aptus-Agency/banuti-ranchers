import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"

import { db } from "@/server/db"
import { alerts } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { alertOut } from "@/server/serializers"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [alert] = await db.select().from(alerts).where(eq(alerts.id, Number(id))).limit(1)
  if (!alert) return jsonError(404, "Alert not found")
  if (alert.status === "RESOLVED") return jsonError(400, "Alert already resolved")

  const [updated] = await db
    .update(alerts)
    .set({ status: "RESOLVED", resolvedBy: auth.user.id, resolvedAt: new Date().toISOString().slice(0, 10) })
    .where(eq(alerts.id, alert.id))
    .returning()
  return NextResponse.json(await alertOut(updated))
}
