import { NextResponse } from "next/server"
import { desc, eq } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, herds, purchases } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const rows = await db.select().from(purchases).orderBy(desc(purchases.date))
  const animalRows = await db.select({ id: animals.id, tag: animals.tagNo }).from(animals)
  const animalTag = new Map(animalRows.map((a) => [a.id, a.tag]))
  return NextResponse.json(
    rows.map((p) => ({
      id: p.id,
      animal_id: p.animalId,
      animal_tag: animalTag.get(p.animalId) ?? null,
      seller: p.seller,
      price_ugx: p.priceUgx,
      date: p.date,
      recorded_by: p.recordedBy,
    }))
  )
}

export async function POST(req: Request) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { animal_tag, breed, sex, seller, price_ugx, date, herd_id } = body ?? {}
  if (!animal_tag || !breed || !sex || !seller || !price_ugx || !date || !herd_id || price_ugx <= 0) {
    return jsonError(422, "Invalid input — check the form")
  }

  const [dup] = await db.select().from(animals).where(eq(animals.tagNo, animal_tag)).limit(1)
  if (dup) return jsonError(409, `Tag ${animal_tag} already exists`)
  const [herd] = await db.select().from(herds).where(eq(herds.id, Number(herd_id))).limit(1)
  if (!herd) return jsonError(404, `Herd ${herd_id} not found`)

  const [animal] = await db
    .insert(animals)
    .values({
      tagNo: animal_tag,
      breed,
      sex,
      purpose: "beef",
      source: "PURCHASED",
      acquiredAt: date,
      currentHerdId: herd.id,
      notes: "Auto-registered from purchase record",
    })
    .returning()

  const [created] = await db
    .insert(purchases)
    .values({
      clientUuid: body.client_uuid || crypto.randomUUID(),
      animalId: animal.id,
      seller,
      priceUgx: Number(price_ugx),
      date,
      recordedBy: auth.user.id,
    })
    .returning()

  return NextResponse.json(
    {
      id: created.id,
      animal_id: created.animalId,
      animal_tag: animal.tagNo,
      seller: created.seller,
      price_ugx: created.priceUgx,
      date: created.date,
      recorded_by: created.recordedBy,
    },
    { status: 201 }
  )
}
