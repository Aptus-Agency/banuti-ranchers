import { NextResponse } from "next/server"
import { desc, eq } from "drizzle-orm"

import { db } from "@/server/db"
import { alerts } from "@/server/schema"
import { requireAuth } from "@/server/auth"
import { alertOut } from "@/server/serializers"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const status = new URL(req.url).searchParams.get("status")

  const rows = await db
    .select()
    .from(alerts)
    .where(status ? eq(alerts.status, status.toUpperCase()) : undefined)
    .orderBy(desc(alerts.createdAt), desc(alerts.id))
  return NextResponse.json(await Promise.all(rows.map(alertOut)))
}
