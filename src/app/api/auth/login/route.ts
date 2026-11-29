import { NextResponse } from "next/server"

import { apiUser, jsonError, signToken, verifyCredentials } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const username = body?.username
  const password = body?.password
  if (typeof username !== "string" || typeof password !== "string") {
    return jsonError(422, "Invalid input — check the form")
  }
  const user = await verifyCredentials(username, password)
  if (!user) return jsonError(401, "Invalid username or password")
  if (!user.active) return jsonError(403, "Account deactivated — contact the owner")
  return NextResponse.json({
    access_token: signToken(user),
    token_type: "bearer",
    user: apiUser(user),
  })
}
