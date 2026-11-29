import { NextResponse } from "next/server"
import { and, desc, eq, isNull, like, type SQL } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, healthCases, herds } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { RuleError, addDays, getAnimal, makeMovement } from "@/server/rules"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const openOnly = new URL(req.url).searchParams.get("open_only") === "true"
  const conditions: SQL[] = []
  if (openOnly) conditions.push(isNull(healthCases.sickbayOutAt))
  const rows = await db
    .select()
    .from(healthCases)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(healthCases.sickbayInAt))

  const animalRows = await db.select({ id: animals.id, tag: animals.tagNo }).from(animals)
  const animalTag = new Map(animalRows.map((a) => [a.id, a.tag]))
  return NextResponse.json(
    rows.map((hc) => ({
      id: hc.id,
      animal_id: hc.animalId,
      animal_tag: animalTag.get(hc.animalId) ?? null,
      diagnosis: hc.diagnosis,
      vet_id: hc.vetId,
      sickbay_in_at: hc.sickbayInAt,
      sickbay_out_at: hc.sickbayOutAt,
      clearance_due_at: hc.clearanceDueAt,
      outcome: hc.outcome,
      recorded_by: hc.recordedBy,
    }))
  )
}

export async function POST(req: Request) {
  const auth = await requireAuth(req, ["owner", "manager", "vet"])
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { animal_id, sickbay_in_at } = body ?? {}
  if (!animal_id || !sickbay_in_at) return jsonError(422, "Invalid input — check the form")

  const animal = await getAnimal(Number(animal_id))
  if (!animal) return jsonError(404, `Animal ${animal_id} not found`)

  const [sickbay] = await db.select().from(herds).where(like(herds.name, "SickBay%")).limit(1)
  if (!sickbay) return jsonError(500, "SickBay herd missing — run the seed script")

  const clientUuid: string = body.client_uuid || crypto.randomUUID()
  if (animal.currentHerdId !== sickbay.id) {
    try {
      await makeMovement({
        animal,
        toHerdId: sickbay.id,
        movedAt: sickbay_in_at,
        reason: body.diagnosis || "sick",
        recordedBy: auth.user.id,
        clientUuid: `${clientUuid}-mv`,
      })
    } catch (err) {
      if (err instanceof RuleError) return jsonError(err.status, err.message)
      throw err
    }
  }

  const [created] = await db
    .insert(healthCases)
    .values({
      clientUuid,
      animalId: animal.id,
      diagnosis: body.diagnosis || null,
      vetId: auth.user.id,
      sickbayInAt: sickbay_in_at,
      clearanceDueAt: addDays(sickbay_in_at, 4),
      recordedBy: auth.user.id,
    })
    .returning()

  return NextResponse.json(
    {
      id: created.id,
      animal_id: created.animalId,
      animal_tag: animal.tagNo,
      diagnosis: created.diagnosis,
      vet_id: created.vetId,
      sickbay_in_at: created.sickbayInAt,
      sickbay_out_at: created.sickbayOutAt,
      clearance_due_at: created.clearanceDueAt,
      outcome: created.outcome,
      recorded_by: created.recordedBy,
    },
    { status: 201 }
  )
}
