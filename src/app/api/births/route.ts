import { NextResponse } from "next/server"
import { desc, eq, like } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, births, herds } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { getAnimal } from "@/server/rules"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const rows = await db.select().from(births).orderBy(desc(births.date))
  const animalRows = await db.select({ id: animals.id, tag: animals.tagNo }).from(animals)
  const animalTag = new Map(animalRows.map((a) => [a.id, a.tag]))
  return NextResponse.json(
    rows.map((b) => ({
      id: b.id,
      mother_id: b.motherId,
      mother_tag: b.motherId ? animalTag.get(b.motherId) ?? null : null,
      calf_tag: b.calfTag,
      calf_sex: b.calfSex,
      date: b.date,
      herd_id: b.herdId,
      recorded_by: b.recordedBy,
    }))
  )
}

export async function POST(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { calf_tag, calf_sex, date } = body ?? {}
  if (!calf_tag || !calf_sex || !date) return jsonError(422, "Invalid input — check the form")
  if (calf_sex !== "M" && calf_sex !== "F") return jsonError(422, "Invalid input — check the form")

  const [dup] = await db.select().from(animals).where(eq(animals.tagNo, calf_tag)).limit(1)
  if (dup) return jsonError(409, `Tag ${calf_tag} already exists`)

  const mother = body.mother_id ? await getAnimal(Number(body.mother_id)) : null

  // Calves are auto-registered in the Nursery (explicit herd_id overrides).
  // The mother stays where she is — the operator moves her back manually.
  let herdId: number | null = null
  if (body.herd_id) {
    herdId = Number(body.herd_id)
  } else {
    const [nursery] = await db.select().from(herds).where(like(herds.name, "Nursery%")).limit(1)
    if (!nursery) return jsonError(500, "Nursery herd missing — run the seed script")
    herdId = nursery.id
  }

  await db.insert(animals).values({
    tagNo: calf_tag,
    breed: mother?.breed ?? "Unknown",
    sex: calf_sex,
    dob: date,
    purpose: "beef",
    source: "BRED",
    acquiredAt: date,
    currentHerdId: herdId,
    motherId: mother?.id ?? null,
    notes: "Auto-registered from birth record",
  })
  const [created] = await db
    .insert(births)
    .values({
      clientUuid: body.client_uuid || crypto.randomUUID(),
      motherId: mother?.id ?? null,
      calfTag: calf_tag,
      calfSex: calf_sex,
      date,
      herdId,
      recordedBy: auth.user.id,
      notes: body.notes || null,
    })
    .returning()

  return NextResponse.json(
    {
      id: created.id,
      mother_id: created.motherId,
      mother_tag: mother?.tagNo ?? null,
      calf_tag: created.calfTag,
      calf_sex: created.calfSex,
      date: created.date,
      herd_id: created.herdId,
      recorded_by: created.recordedBy,
    },
    { status: 201 }
  )
}
