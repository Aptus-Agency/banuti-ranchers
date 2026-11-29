import type { alerts, expenses } from "./schema"
import { eq } from "drizzle-orm"
import { db } from "./db"
import { animals, herds } from "./schema"

/** Response shape helpers shared across route handlers. */

/** DB stores enum names ("VET_MEDS"); API returns lowercase values ("vet_meds"). */
export function expenseOut(row: typeof expenses.$inferSelect) {
  return {
    id: row.id,
    category: row.category.toLowerCase(),
    amount_ugx: row.amountUgx,
    date: row.date,
    description: row.description,
    herd_id: row.herdId,
    recorded_by: row.recordedBy,
    voided: row.voided,
  }
}

/** Alerts: DB stores enum names ("COUNT_MISMATCH"); API returns lowercase values. */
export async function alertOut(row: typeof alerts.$inferSelect) {
  let animalTag: string | null = null
  let herdName: string | null = null
  if (row.animalId !== null) {
    const [animal] = await db.select().from(animals).where(eq(animals.id, row.animalId)).limit(1)
    animalTag = animal?.tagNo ?? null
  }
  if (row.herdId !== null) {
    const [herd] = await db.select().from(herds).where(eq(herds.id, row.herdId)).limit(1)
    herdName = herd?.name ?? null
  }
  return {
    id: row.id,
    type: row.type.toLowerCase(),
    severity: row.severity,
    animal_id: row.animalId,
    animal_tag: animalTag,
    herd_id: row.herdId,
    herd_name: herdName,
    message: row.message,
    raised_at: row.raisedAt,
    created_at: row.createdAt ? row.createdAt.toISOString().replace(/\.\d+Z$/, "") : null,
    status: row.status,
    resolved_by: row.resolvedBy,
  }
}
