import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, deaths } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [animal] = await db.select().from(animals).where(eq(animals.id, Number(id))).limit(1)
  if (!animal) return jsonError(404, `Animal ${id} not found`)
  if (animal.status === "DECEASED" || animal.status === "SOLD") {
    return jsonError(400, `Animal is already ${animal.status}`)
  }

  const body = await req.json().catch(() => ({}))
  if (!body?.date) return jsonError(422, "Invalid input — check the form")

  await db.insert(deaths).values({
    clientUuid: body.client_uuid || crypto.randomUUID(),
    animalId: animal.id,
    date: body.date,
    cause: body.cause || null,
    recordedBy: auth.user.id,
  })
  await db.update(animals).set({ status: "DECEASED" }).where(eq(animals.id, animal.id))

  return NextResponse.json({ ok: true, animal_id: animal.id, status: "DECEASED" }, { status: 201 })
}
