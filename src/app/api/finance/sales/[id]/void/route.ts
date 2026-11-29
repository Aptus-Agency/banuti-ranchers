import { NextResponse } from "next/server"
import { eq, like } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, herds, sales } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/** Owner/manager full control: void a mistaken sale — audit trail survives. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [sale] = await db.select().from(sales).where(eq(sales.id, Number(id))).limit(1)
  if (!sale) return jsonError(404, "Sale not found")
  if (sale.voided) return jsonError(400, "Sale already voided")

  await db.update(sales).set({ voided: true }).where(eq(sales.id, sale.id))
  const [animal] = await db.select().from(animals).where(eq(animals.id, sale.animalId)).limit(1)
  if (animal && animal.status === "SOLD") {
    const [saleHerd] = await db.select().from(herds).where(like(herds.name, "%Sale%")).limit(1)
    await db
      .update(animals)
      .set({ status: "FOR_SALE", currentHerdId: saleHerd?.id ?? null })
      .where(eq(animals.id, animal.id))
  }

  const [updated] = await db.select().from(sales).where(eq(sales.id, sale.id)).limit(1)
  return NextResponse.json({
    id: updated.id,
    animal_id: updated.animalId,
    animal_tag: animal?.tagNo ?? null,
    buyer: updated.buyer,
    price_ugx: updated.priceUgx,
    date: updated.date,
    recorded_by: updated.recordedBy,
    voided: updated.voided,
  })
}
