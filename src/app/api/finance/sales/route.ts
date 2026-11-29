import { NextResponse } from "next/server"
import { desc, eq, like } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, herds, sales } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { getAnimal } from "@/server/rules"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

async function saleOut(sale: typeof sales.$inferSelect) {
  const [animal] = await db.select().from(animals).where(eq(animals.id, sale.animalId)).limit(1)
  return {
    id: sale.id,
    animal_id: sale.animalId,
    animal_tag: animal?.tagNo ?? null,
    buyer: sale.buyer,
    price_ugx: sale.priceUgx,
    date: sale.date,
    recorded_by: sale.recordedBy,
    voided: sale.voided,
  }
}

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const rows = await db.select().from(sales).orderBy(desc(sales.date))
  return NextResponse.json(await Promise.all(rows.map(saleOut)))
}

export async function POST(req: Request) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { animal_id, buyer, price_ugx, date } = body ?? {}
  if (!animal_id || !buyer || !price_ugx || !date || price_ugx <= 0) {
    return jsonError(422, "Invalid input — check the form")
  }

  const animal = await getAnimal(Number(animal_id))
  if (!animal) return jsonError(404, `Animal ${animal_id} not found`)
  if (animal.status === "SOLD") return jsonError(400, `${animal.tagNo} is already sold`)
  if (animal.status === "DECEASED") return jsonError(400, `${animal.tagNo} is deceased`)

  const [created] = await db
    .insert(sales)
    .values({
      clientUuid: body.client_uuid || crypto.randomUUID(),
      animalId: animal.id,
      buyer,
      priceUgx: Number(price_ugx),
      date,
      recordedBy: auth.user.id,
    })
    .returning()
  await db
    .update(animals)
    .set({ status: "SOLD", currentHerdId: null })
    .where(eq(animals.id, animal.id))

  return NextResponse.json(
    {
      ...((await saleOut(created)) as Record<string, unknown>),
      animal_tag: animal.tagNo,
    },
    { status: 201 }
  )
}
