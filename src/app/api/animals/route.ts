import { NextResponse } from "next/server"
import { and, asc, eq, ilike, inArray, type SQL } from "drizzle-orm"

import { db } from "@/server/db"
import { animals, herds } from "@/server/schema"
import { jsonError, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export const LIVE = ["ACTIVE", "IN_SICKBAY", "FOR_SALE", "MISSING"]

async function animalOut(row: typeof animals.$inferSelect) {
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

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error

  const url = new URL(req.url)
  const liveOnly = url.searchParams.get("live_only") !== "false"
  const status = url.searchParams.get("status")
  const herdId = url.searchParams.get("herd_id")
  const search = url.searchParams.get("search")

  const conditions: SQL[] = []
  if (liveOnly) conditions.push(inArray(animals.status, LIVE))
  if (status) conditions.push(eq(animals.status, status.toUpperCase()))
  if (herdId) conditions.push(eq(animals.currentHerdId, Number(herdId)))
  if (search) conditions.push(ilike(animals.tagNo, `%${search}%`))

  const rows = await db
    .select()
    .from(animals)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(animals.tagNo))
  return NextResponse.json(await Promise.all(rows.map(animalOut)))
}

export async function POST(req: Request) {
  const auth = await requireAuth(req, ["owner", "manager"])
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { tag_no, breed, sex, acquired_at, current_herd_id } = body ?? {}
  if (!tag_no || !breed || !sex || !acquired_at || !current_herd_id) {
    return jsonError(422, "Invalid input — check the form")
  }
  if (sex !== "M" && sex !== "F") return jsonError(422, "Invalid input — check the form")

  const [dup] = await db.select().from(animals).where(eq(animals.tagNo, tag_no)).limit(1)
  if (dup) return jsonError(409, `Tag ${tag_no} already exists`)
  const [herd] = await db.select().from(herds).where(eq(herds.id, Number(current_herd_id))).limit(1)
  if (!herd) return jsonError(404, `Herd ${current_herd_id} not found`)

  const [created] = await db
    .insert(animals)
    .values({
      tagNo: tag_no,
      breed,
      sex,
      dob: body.dob || null,
      purpose: body.purpose || "beef",
      source: body.source || "BRED",
      acquiredAt: acquired_at,
      currentHerdId: Number(current_herd_id),
      notes: body.notes || null,
    })
    .returning()
  return NextResponse.json(await animalOut(created), { status: 201 })
}
