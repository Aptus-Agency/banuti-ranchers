import { NextResponse } from "next/server"
import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, herds, movements } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { RuleError, getAnimal, makeMovement } from "@/server/rules"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error

  const url = new URL(req.url)
  const fromDate = url.searchParams.get("from_date")
  const toDate = url.searchParams.get("to_date")
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 200), 1000)

  const conditions: SQL[] = []
  if (fromDate) conditions.push(gte(movements.movedAt, fromDate))
  if (toDate) conditions.push(lte(movements.movedAt, toDate))

  const rows = await db
    .select()
    .from(movements)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(movements.movedAt), desc(movements.id))
    .limit(limit)

  const herdRows = await db.select().from(herds)
  const herdName = new Map(herdRows.map((h) => [h.id, h.name]))
  const animalRows = await db.select({ id: animals.id, tag: animals.tagNo }).from(animals)
  const animalTag = new Map(animalRows.map((a) => [a.id, a.tag]))

  return NextResponse.json(
    rows.map((m) => ({
      id: m.id,
      animal_id: m.animalId,
      from_herd_id: m.fromHerdId,
      to_herd_id: m.toHerdId,
      from_herd_name: m.fromHerdId ? herdName.get(m.fromHerdId) ?? null : null,
      to_herd_name: herdName.get(m.toHerdId) ?? null,
      animal_tag: animalTag.get(m.animalId) ?? null,
      moved_at: m.movedAt,
      reason: m.reason,
      recorded_by: m.recordedBy,
    }))
  )
}

export async function POST(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { animal_id, to_herd_id, moved_at } = body ?? {}
  if (!animal_id || !to_herd_id || !moved_at) {
    return jsonError(422, "Invalid input — check the form")
  }
  const clientUuid: string = body.client_uuid || crypto.randomUUID()

  const animal = await getAnimal(Number(animal_id))
  if (!animal) return jsonError(404, `Animal ${animal_id} not found`)

  try {
    await makeMovement({
      animal,
      toHerdId: Number(to_herd_id),
      movedAt: moved_at,
      reason: body.reason || null,
      recordedBy: auth.user.id,
      clientUuid,
    })
  } catch (err) {
    if (err instanceof RuleError) return jsonError(err.status, err.message)
    throw err
  }

  const [created] = await db.select().from(movements).where(eq(movements.clientUuid, clientUuid)).limit(1)
  const [toHerd] = await db.select().from(herds).where(eq(herds.id, created.toHerdId)).limit(1)
  const fromHerd = created.fromHerdId
    ? (await db.select().from(herds).where(eq(herds.id, created.fromHerdId)).limit(1))[0]
    : null

  return NextResponse.json(
    {
      id: created.id,
      animal_id: created.animalId,
      from_herd_id: created.fromHerdId,
      to_herd_id: created.toHerdId,
      from_herd_name: fromHerd?.name ?? null,
      to_herd_name: toHerd?.name ?? null,
      animal_tag: animal.tagNo,
      moved_at: created.movedAt,
      reason: created.reason,
      recorded_by: created.recordedBy,
    },
    { status: 201 }
  )
}
