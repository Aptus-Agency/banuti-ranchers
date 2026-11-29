import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"

import { db } from "@/server/db"
import { animals } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

async function animalOut(row: typeof animals.$inferSelect) {
  const { herds } = await import("@/server/schema")
  let currentHerdName: string | null = null
  if (row.currentHerdId !== null) {
    const [herd] = await db.select().from(herds).where(eq(herds.id, row.currentHerdId)).limit(1)
    currentHerdName = herd?.name ?? null
  }
  return {
    id: row.id,
    tag_no: row.tagNo,
    breed: row.breed,
    sex: row.sex,
    dob: row.dob,
    purpose: row.purpose,
    source: row.source,
    acquired_at: row.acquiredAt,
    status: row.status,
    current_herd_id: row.currentHerdId,
    current_herd_name: currentHerdName,
    mother_id: row.motherId,
    notes: row.notes,
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const { id } = await params
  const [animal] = await db.select().from(animals).where(eq(animals.id, Number(id))).limit(1)
  if (!animal) return jsonError(404, `Animal ${id} not found`)
  return NextResponse.json(await animalOut(animal))
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [animal] = await db.select().from(animals).where(eq(animals.id, Number(id))).limit(1)
  if (!animal) return jsonError(404, `Animal ${id} not found`)

  const body = await req.json().catch(() => ({}))
  const patch: Record<string, unknown> = {}
  if (typeof body.tag_no === "string") patch.tagNo = body.tag_no
  if (typeof body.breed === "string") patch.breed = body.breed
  if (typeof body.purpose === "string") patch.purpose = body.purpose
  if (typeof body.notes === "string") patch.notes = body.notes
  if (typeof body.status === "string") patch.status = body.status.toUpperCase()

  if (Object.keys(patch).length === 0) return NextResponse.json(await animalOut(animal))
  const [updated] = await db.update(animals).set(patch).where(eq(animals.id, animal.id)).returning()
  return NextResponse.json(await animalOut(updated))
}
