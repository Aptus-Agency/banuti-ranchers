import { NextResponse } from "next/server"
import { eq, or } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, births, deaths, healthCases, herds, movements, purchases, sales } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/** Every recorded event on one animal, newest first. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const { id } = await params
  const animalId = Number(id)
  const [animal] = await db.select().from(animals).where(eq(animals.id, animalId)).limit(1)
  if (!animal) return jsonError(404, `Animal ${animalId} not found`)

  const herdRows = await db.select().from(herds)
  const herdName = new Map(herdRows.map((h) => [h.id, h.name]))

  const events: { date: string; kind: string; detail: string }[] = []

  const mvs = await db.select().from(movements).where(eq(movements.animalId, animalId))
  for (const mv of mvs) {
    events.push({
      date: mv.movedAt,
      kind: "movement",
      detail:
        `Moved ${herdName.get(mv.fromHerdId ?? -1) ?? "—"} → ${herdName.get(mv.toHerdId) ?? "—"}` +
        (mv.reason ? ` (${mv.reason})` : ""),
    })
  }

  const birthRows = await db
    .select()
    .from(births)
    .where(or(eq(births.motherId, animalId), eq(births.calfTag, animal.tagNo)))
  for (const b of birthRows) {
    events.push({ date: b.date, kind: "birth", detail: `Birth recorded — calf ${b.calfTag} (${b.calfSex})` })
  }

  const cases = await db.select().from(healthCases).where(eq(healthCases.animalId, animalId))
  for (const hc of cases) {
    events.push({
      date: hc.sickbayInAt,
      kind: "health",
      detail:
        `SickBay in — ${hc.diagnosis ?? "undiagnosed"} (clearance due ${hc.clearanceDueAt})` +
        (hc.sickbayOutAt ? `; out ${hc.sickbayOutAt} (${hc.outcome})` : ""),
    })
  }

  const saleRows = await db.select().from(sales).where(eq(sales.animalId, animalId))
  for (const s of saleRows) {
    events.push({
      date: s.date,
      kind: "sale",
      detail: `Sold to ${s.buyer} for ${s.priceUgx.toLocaleString("en-UG")} UGX${s.voided ? " [VOIDED]" : ""}`,
    })
  }

  const purchaseRows = await db.select().from(purchases).where(eq(purchases.animalId, animalId))
  for (const p of purchaseRows) {
    events.push({
      date: p.date,
      kind: "purchase",
      detail: `Purchased from ${p.seller} for ${p.priceUgx.toLocaleString("en-UG")} UGX`,
    })
  }

  const deathRows = await db.select().from(deaths).where(eq(deaths.animalId, animalId))
  for (const d of deathRows) {
    events.push({ date: d.date, kind: "death", detail: `Died — ${d.cause ?? "cause unknown"}` })
  }

  events.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  return NextResponse.json(events)
}
