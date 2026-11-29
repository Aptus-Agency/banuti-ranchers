import { NextResponse } from "next/server"

import { apiUser, requireAuth } from "@/server/auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  return NextResponse.json(apiUser(auth.user))
}
