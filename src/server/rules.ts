import { and, eq, isNull } from "drizzle-orm"

import { db } from "./db"
import { animals, healthCases, herds, movements, type AnimalRow, type HerdRow } from "./schema"

export const SICKBAY_DAYS = 4

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z")
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export async function getHerd(herdId: number): Promise<HerdRow | null> {
  const [herd] = await db.select().from(herds).where(eq(herds.id, herdId)).limit(1)
  return herd ?? null
}

export async function getAnimal(animalId: number): Promise<AnimalRow | null> {
  const [animal] = await db.select().from(animals).where(eq(animals.id, animalId)).limit(1)
  return animal ?? null
}

export class RuleError extends Error {
  status: number
  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
  }
}

/**
 * Port of banuti-backend/app/services/rules.py — validate + record a movement,
 * applying derived state changes automatically:
 * - MAIN→MAIN moves are forbidden
 * - SickBay entry auto-opens a health case with the 4-day clearance deadline
 * - returning to a main herd auto-closes the open health case
 */
export async function makeMovement(opts: {
  animal: AnimalRow
  toHerdId: number
  movedAt: string
  reason: string | null
  recordedBy: number
  clientUuid: string
}): Promise<void> {
  const { animal, toHerdId, movedAt, reason, recordedBy, clientUuid } = opts

  const [dupe] = await db
    .select({ id: movements.id })
    .from(movements)
    .where(eq(movements.clientUuid, clientUuid))
    .limit(1)
  if (dupe) throw new RuleError(409, "Duplicate movement (client_uuid already synced)")

  if (animal.status === "SOLD" || animal.status === "DECEASED") {
    throw new RuleError(400, `Animal ${animal.tagNo} is ${animal.status} and cannot move`)
  }

  const toHerd = await getHerd(toHerdId)
  if (!toHerd) throw new RuleError(404, `Herd ${toHerdId} not found`)

  // Rule: animals never move between main herds.
  const fromHerd = animal.currentHerdId ? await getHerd(animal.currentHerdId) : null
  if (toHerd.type === "MAIN" && fromHerd?.type === "MAIN" && fromHerd.id !== toHerd.id) {
    throw new RuleError(
      400,
      "Animals can never move from one main herd to another (e.g. Herd A → Herd C is not allowed)"
    )
  }

  await db.insert(movements).values({
    clientUuid,
    animalId: animal.id,
    fromHerdId: animal.currentHerdId,
    toHerdId,
    movedAt,
    reason,
    recordedBy,
  })

  // Derived state — no manual record adjustment needed anywhere.
  if (toHerd.type === "TEMPORARY") {
    if (toHerd.name.toLowerCase().startsWith("sickbay")) {
      await db
        .update(animals)
        .set({ currentHerdId: toHerdId, status: "IN_SICKBAY" })
        .where(eq(animals.id, animal.id))
      // open a health case with the 4-day clearance deadline (if none open)
      const [existing] = await db
        .select({ id: healthCases.id })
        .from(healthCases)
        .where(and(eq(healthCases.animalId, animal.id), isNull(healthCases.sickbayOutAt)))
        .limit(1)
      if (!existing) {
        await db.insert(healthCases).values({
          clientUuid: `${clientUuid}-hc`,
          animalId: animal.id,
          sickbayInAt: movedAt,
          clearanceDueAt: addDays(movedAt, SICKBAY_DAYS),
          recordedBy,
        })
      }
      return
    }
    if (toHerd.name.toLowerCase().includes("sale")) {
      await db
        .update(animals)
        .set({ currentHerdId: toHerdId, status: "FOR_SALE" })
        .where(eq(animals.id, animal.id))
      return
    }
    // maternity / nursery
    await db.update(animals).set({ currentHerdId: toHerdId, status: "ACTIVE" }).where(eq(animals.id, animal.id))
    return
  }

  // returning to a main herd: close any open health case
  if (animal.status === "IN_SICKBAY") {
    const [openCase] = await db
      .select()
      .from(healthCases)
      .where(and(eq(healthCases.animalId, animal.id), isNull(healthCases.sickbayOutAt)))
      .limit(1)
    if (openCase) {
      await db
        .update(healthCases)
        .set({
          sickbayOutAt: movedAt,
          outcome: openCase.outcome ?? "RECOVERED",
        })
        .where(eq(healthCases.id, openCase.id))
    }
  }
  await db.update(animals).set({ currentHerdId: toHerdId, status: "ACTIVE" }).where(eq(animals.id, animal.id))
}
