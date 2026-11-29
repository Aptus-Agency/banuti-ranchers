import { NextResponse } from "next/server"
import { and, desc, eq, isNull, like } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, deaths, healthCases, herds, movements } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"
import { RuleError, getAnimal, makeMovement } from "@/server/rules"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/** Vet (or owner/manager) closes a case: RECOVERED returns the animal to its origin main herd. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner", "manager", "vet"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [hc] = await db.select().from(healthCases).where(eq(healthCases.id, Number(id))).limit(1)
  if (!hc) return jsonError(404, "Health case not found")
  if (hc.sickbayOutAt !== null) return jsonError(400, "Case already closed")

  const body = await req.json().catch(() => null)
  const { outcome, sickbay_out_at } = body ?? {}
  if (!outcome || !sickbay_out_at) return jsonError(422, "Invalid input — check the form")
  if (!["RECOVERED", "SOLD", "DIED"].includes(outcome)) {
    return jsonError(422, "Invalid input — check the form")
  }

  const animal = await getAnimal(hc.animalId)
  if (!animal) return jsonError(404, "Animal not found")

  await db
    .update(healthCases)
    .set({ sickbayOutAt: sickbay_out_at, outcome })
    .where(eq(healthCases.id, hc.id))

  if (outcome === "RECOVERED") {
    // the last MAIN herd the animal lived in before entering the SickBay
    const lastMainMove = await db
      .select({ toHerdId: movements.toHerdId })
      .from(movements)
      .innerJoin(herds, eq(movements.toHerdId, herds.id))
      .where(and(eq(movements.animalId, animal.id), eq(herds.type, "MAIN")))
      .orderBy(desc(movements.movedAt), desc(movements.id))
      .limit(1)
    const originId = lastMainMove[0]?.toHerdId
    if (originId && animal.currentHerdId !== originId) {
      try {
        await makeMovement({
          animal,
          toHerdId: originId,
          movedAt: sickbay_out_at,
          reason: "recovered",
          recordedBy: auth.user.id,
          clientUuid: `close-${hc.id}-${sickbay_out_at}-mv`,
        })
      } catch (err) {
        if (err instanceof RuleError) return jsonError(err.status, err.message)
        throw err
      }
    }
    await db.update(animals).set({ status: "ACTIVE" }).where(eq(animals.id, animal.id))
  } else if (outcome === "DIED") {
    await db.insert(deaths).values({
      clientUuid: `close-${hc.id}-death`,
      animalId: animal.id,
      date: sickbay_out_at,
      cause: hc.diagnosis,
      recordedBy: auth.user.id,
    })
    await db.update(animals).set({ status: "DECEASED" }).where(eq(animals.id, animal.id))
  } else if (outcome === "SOLD") {
    await db.update(animals).set({ status: "FOR_SALE" }).where(eq(animals.id, animal.id))
  }

  const [updated] = await db.select().from(healthCases).where(eq(healthCases.id, hc.id)).limit(1)
  return NextResponse.json({
    id: updated.id,
    animal_id: updated.animalId,
    animal_tag: animal.tagNo,
    diagnosis: updated.diagnosis,
    vet_id: updated.vetId,
    sickbay_in_at: updated.sickbayInAt,
    sickbay_out_at: updated.sickbayOutAt,
    clearance_due_at: updated.clearanceDueAt,
    outcome: updated.outcome,
    recorded_by: updated.recordedBy,
  })
}
