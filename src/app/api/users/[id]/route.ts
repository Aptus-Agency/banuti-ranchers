import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"

import { db } from "@/server/db"
import { users } from "@/server/schema"
import { apiUser, jsonError, requireAuth, roleToDb } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, ["owner"])
  if ("error" in auth) return auth.error
  const { id } = await params
  const [target] = await db.select().from(users).where(eq(users.id, Number(id))).limit(1)
  if (!target) return jsonError(404, "User not found")

  const body = await req.json().catch(() => ({}))
  const patch: Record<string, unknown> = {}
  if (typeof body.name === "string") patch.name = body.name
  if (typeof body.phone === "string") patch.phone = body.phone
  if (typeof body.role === "string") patch.role = roleToDb(body.role)
  if (typeof body.active === "boolean") {
    if (target.id === auth.user.id && body.active === false) {
      return jsonError(400, "You cannot deactivate your own account")
    }
    patch.active = body.active
  }
  if (typeof body.password === "string") patch.passwordHash = await bcrypt.hash(body.password, 12)

  if (Object.keys(patch).length === 0) return NextResponse.json(apiUser(target))
  const [updated] = await db.update(users).set(patch).where(eq(users.id, target.id)).returning()
  return NextResponse.json(apiUser(updated))
}
