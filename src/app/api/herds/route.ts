import { NextResponse } from "next/server"
import { and, asc, count, eq, inArray, isNotNull } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, herds } from "@/server/schema"
import { requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const LIVE = ["ACTIVE", "IN_SICKBAY", "FOR_SALE", "MISSING"]

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error

  const rows = await db.select().from(herds).orderBy(asc(herds.type), asc(herds.id))
  const counts = await db
    .select({ herdId: animals.currentHerdId, n: count() })
    .from(animals)
    .where(and(isNotNull(animals.currentHerdId), inArray(animals.status, LIVE)))
    .groupBy(animals.currentHerdId)
  const countByHerd = new Map(counts.map((c) => [c.herdId, c.n]))

  return NextResponse.json(
    rows.map((h) => ({
      id: h.id,
      name: h.name,
      type: h.type,
      notes: h.notes,
      animal_count: countByHerd.get(h.id) ?? 0,
    }))
  )
}
