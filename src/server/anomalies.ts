import { and, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm"

import { db } from "./db"
import { alerts, animals, dailyCounts, deaths, healthCases, herds, movements, sales } from "./schema"

/**
 * Port of banuti-backend/app/services/anomalies.py — the 5 anomaly rules.
 * Raises alerts; never auto-corrects physical data.
 */
export async function scanAnomalies(today?: string): Promise<{ rules_run: number; new_alerts: number }> {
  const now = today ?? new Date().toISOString().slice(0, 10)
  const todayMs = new Date(now + "T00:00:00Z").getTime()
  const daysAgo = (n: number) => {
    const d = new Date(todayMs - n * 86_400_000)
    return d.toISOString().slice(0, 10)
  }
  let found = 0

  const hasOpenAlert = async (type: string, animalId: number | null, herdId: number | null) => {
    const conditions = [eq(alerts.type, type), eq(alerts.status, "OPEN")]
    conditions.push(animalId === null ? isNull(alerts.animalId) : eq(alerts.animalId, animalId))
    conditions.push(herdId === null ? isNull(alerts.herdId) : eq(alerts.herdId, herdId))
    const [row] = await db.select({ id: alerts.id }).from(alerts).where(and(...conditions)).limit(1)
    return !!row
  }

  const raise = async (opts: {
    type: string
    severity: string
    message: string
    raisedAt: string
    animalId?: number | null
    herdId?: number | null
  }) => {
    const animalId = opts.animalId ?? null
    const herdId = opts.herdId ?? null
    if (await hasOpenAlert(opts.type, animalId, herdId)) return
    await db.insert(alerts).values({
      type: opts.type,
      severity: opts.severity,
      animalId,
      herdId,
      message: opts.message,
      raisedAt: opts.raisedAt,
    })
    found += 1
  }

  const LIVE = ["ACTIVE", "IN_SICKBAY", "FOR_SALE"]

  // 1. SickBay stays beyond the 4-day clearance window are HIGH.
  const overdueCases = await db
    .select()
    .from(healthCases)
    .where(and(isNull(healthCases.sickbayOutAt), lt(healthCases.clearanceDueAt, now)))
  for (const hc of overdueCases) {
    const [animal] = await db.select().from(animals).where(eq(animals.id, hc.animalId)).limit(1)
    if (!animal || animal.status !== "IN_SICKBAY") continue
    const daysIn = Math.round((todayMs - new Date(hc.sickbayInAt + "T00:00:00Z").getTime()) / 86_400_000)
    const daysOver = Math.round((todayMs - new Date(hc.clearanceDueAt + "T00:00:00Z").getTime()) / 86_400_000)
    await raise({
      type: "SICKBAY_OVERDUE",
      severity: "HIGH",
      message: `${animal.tagNo} has been in the SickBay for ${daysIn} days (clearance was due ${hc.clearanceDueAt}, ${daysOver} day(s) overdue). Sell before value drops further or provide more specialized care.`,
      raisedAt: now,
      animalId: animal.id,
      herdId: animal.currentHerdId,
    })
  }

  // 2. Physical daily count does not match the system count.
  const allHerds = await db.select().from(herds)
  for (const herd of allHerds) {
    const [systemCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(animals)
      .where(and(eq(animals.currentHerdId, herd.id), inArray(animals.status, LIVE)))
    const [latest] = await db
      .select()
      .from(dailyCounts)
      .where(eq(dailyCounts.herdId, herd.id))
      .orderBy(desc(dailyCounts.date))
      .limit(1)
    if (latest && latest.count !== (systemCount?.count ?? 0) && latest.date >= daysAgo(7)) {
      await raise({
        type: "COUNT_MISMATCH",
        severity: "HIGH",
        message: `Count mismatch in ${herd.name}: physical head-count on ${latest.date} was ${latest.count} but system has ${systemCount?.count}. Physical discrepancies need human resolution.`,
        raisedAt: now,
        herdId: herd.id,
      })
    }
  }

  // 3. Animals parked in the Sale Block too long.
  const saleHerds = allHerds.filter((h) => h.name.toLowerCase().includes("sale"))
  for (const saleHerd of saleHerds) {
    const arrivals = await db
      .select({ animalId: movements.animalId, arrived: sql<string>`max(${movements.movedAt})` })
      .from(movements)
      .where(eq(movements.toHerdId, saleHerd.id))
      .groupBy(movements.animalId)
    const arrivalByAnimal = new Map(arrivals.map((a) => [a.animalId, a.arrived]))
    const stale = await db
      .select()
      .from(animals)
      .where(and(eq(animals.currentHerdId, saleHerd.id), eq(animals.status, "FOR_SALE")))
    for (const a of stale) {
      const arrived = arrivalByAnimal.get(a.id)
      if (!arrived) continue
      const days = Math.round((todayMs - new Date(arrived + "T00:00:00Z").getTime()) / 86_400_000)
      if (days > 30) {
        await raise({
          type: "SALE_BLOCK_STALE",
          severity: "LOW",
          message: `${a.tagNo} has been in the Sale Block for ${days} days without selling. Consider re-pricing or moving back.`,
          raisedAt: now,
          animalId: a.id,
          herdId: saleHerd.id,
        })
      }
    }
  }

  // 4. Mortality above threshold in the last 30 days.
  const since30 = daysAgo(30)
  const [deathCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(deaths)
    .where(gte(deaths.date, since30))
  if ((deathCount?.count ?? 0) >= 2) {
    await raise({
      type: "HIGH_MORTALITY",
      severity: "HIGH",
      message: `${deathCount?.count} deaths recorded in the last 30 days — investigate immediately.`,
      raisedAt: now,
    })
  }

  // 5. Sale price well below the recent breed average.
  const breedAvgs = await db
    .select({ breed: animals.breed, avg: sql<string>`avg(${sales.priceUgx})` })
    .from(sales)
    .innerJoin(animals, eq(sales.animalId, animals.id))
    .where(eq(sales.voided, false))
    .groupBy(animals.breed)
  const avgByBreed = new Map(breedAvgs.map((r) => [r.breed, Number(r.avg)]))
  const allSales = await db.select().from(sales).where(eq(sales.voided, false))
  for (const sale of allSales) {
    const [animal] = await db.select().from(animals).where(eq(animals.id, sale.animalId)).limit(1)
    if (!animal) continue
    const avg = avgByBreed.get(animal.breed)
    if (avg && sale.priceUgx < 0.75 * avg) {
      await raise({
        type: "LOW_SALE_PRICE",
        severity: "MEDIUM",
        message: `${animal.tagNo} (${animal.breed}) sold at ${sale.priceUgx.toLocaleString("en-UG")} UGX — materially below the breed average of ${Math.trunc(avg).toLocaleString("en-UG")} UGX.`,
        raisedAt: sale.date,
        animalId: sale.animalId,
      })
    }
  }

  return { rules_run: 5, new_alerts: found }
}
