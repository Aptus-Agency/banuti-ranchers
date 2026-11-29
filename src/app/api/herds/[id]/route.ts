import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"

import { db } from "@/server/db"
import { herds } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const { id } = await params
  const [herd] = await db.select().from(herds).where(eq(herds.id, Number(id))).limit(1)
  if (!herd) return jsonError(404, "Herd not found")
  return NextResponse.json({ id: herd.id, name: herd.name, type: herd.type, notes: herd.notes })
}
