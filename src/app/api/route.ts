import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET() {
  return NextResponse.json({
    status: "ok",
    system: "Banuti Ranchers",
    site: "Aswa Ranch, Gulu",
    date: new Date().toISOString().slice(0, 10),
  })
}
