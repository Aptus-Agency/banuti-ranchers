import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { eq } from "drizzle-orm"

import { db } from "./db"
import { users, type UserRow } from "./schema"

export const JWT_SECRET = process.env.JWT_SECRET || "banuti-dev-secret-change-me"

/** Role in API form (lowercase, e.g. "owner") — stored uppercase in the DB. */
export type Role = "owner" | "manager" | "vet" | "worker"

export const roleFromDb = (dbRole: string) => dbRole.toLowerCase() as Role
export const roleToDb = (role: Role) => role.toUpperCase()

/** Enum values are lowercase names in the API, uppercase names in the DB. */
export const enumFromDb = (dbValue: string) => dbValue.toLowerCase()
export const enumToDb = (apiValue: string) => apiValue.toUpperCase()

export type ApiUser = {
  id: number
  name: string
  phone: string | null
  role: Role
  username: string
  active: boolean
}

export function apiUser(row: UserRow): ApiUser {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    role: roleFromDb(row.role),
    username: row.username,
    active: row.active,
  }
}

export async function verifyCredentials(username: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)
  if (!user) return null
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) return null
  return user
}

export function signToken(user: UserRow) {
  return jwt.sign(
    { sub: String(user.id), role: user.role.toLowerCase(), name: user.name },
    JWT_SECRET,
    { expiresIn: "720m" }
  )
}

/** Extract + verify the Bearer token, load the user. Returns null when unauthenticated. */
export async function getUser(req: Request): Promise<UserRow | null> {
  const header = req.headers.get("authorization") ?? ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : null
  if (!token) return null
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string }
    if (!payload.sub) return null
    const [user] = await db.select().from(users).where(eq(users.id, Number(payload.sub))).limit(1)
    if (!user || !user.active) return null
    return user
  } catch {
    return null
  }
}

export const jsonError = (status: number, detail: string) =>
  NextResponse.json({ detail }, { status })

/**
 * Route-handler auth guard mirroring the FastAPI dependency:
 * const auth = await requireAuth(req, ["owner", "manager"])
 * if ("error" in auth) return auth.error
 * ... auth.user
 */
export async function requireAuth(
  req: Request,
  roles?: Role[]
): Promise<{ user: UserRow } | { error: NextResponse }> {
  const user = await getUser(req)
  if (!user) return { error: jsonError(401, "Not authenticated") }
  if (roles && !roles.includes(roleFromDb(user.role))) {
    return { error: jsonError(403, "Insufficient permissions") }
  }
  return { user }
}
