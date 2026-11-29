import { NextResponse } from "next/server"

import { requireAuth } from "@/server/auth"
import { scanAnomalies } from "@/server/anomalies"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/** Run the 5 anomaly rules now (also runs automatically after key writes). */
export async function POST(req: Request) {
  const auth = await requireAuth(req)
  if ("error" in auth) return auth.error
  const result = await scanAnomalies()
  return NextResponse.json(result)
}
