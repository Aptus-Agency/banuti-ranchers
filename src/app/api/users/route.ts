import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { asc, eq } from "drizzle-orm"

import { db } from "@/server/db"
import { users } from "@/server/schema"
import { apiUser, jsonError, requireAuth, roleFromDb, roleToDb, type Role } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const ROLES: Role[] = ["owner", "manager", "vet", "worker"]

export async function GET(req: Request) {
  const auth = await requireAuth(req, ["owner"])
  if ("error" in auth) return auth.error
  const rows = await db.select().from(users).orderBy(asc(users.id))
  return NextResponse.json(rows.map(apiUser))
}

export async function POST(req: Request) {
  const auth = await requireAuth(req, ["owner"])
  if ("error" in auth) return auth.error
  const body = await req.json().catch(() => null)
  const { name, username, password, role, phone } = body ?? {}
  if (!name || !username || !password || !role || !ROLES.includes(role)) {
    return jsonError(422, "Invalid input — check the form")
  }
  const [existing] = await db.select().from(users).where(eq(users.username, username)).limit(1)
  if (existing) return jsonError(409, "Username already taken")
  const [created] = await db
    .insert(users)
    .values({
      name,
      username,
      phone: phone || null,
      role: roleToDb(role),
      passwordHash: await bcrypt.hash(password, 12),
    })
    .returning()
  return NextResponse.json(apiUser(created), { status: 201 })
}
