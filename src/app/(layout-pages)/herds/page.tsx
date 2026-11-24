"use client"

import Link from "next/link"

import { useApi } from "@/hooks/use-api"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { HerdTypeBadge } from "@/components/banuti/page-header"

type Herd = {
  id: number
  name: string
  type: string
  notes: string | null
  animal_count: number
}

export default function HerdsPage() {
  const { data: herds, loading } = useApi<Herd[]>("/herds")

  const main = herds?.filter((h) => h.type === "MAIN") ?? []
  const temp = herds?.filter((h) => h.type === "TEMPORARY") ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Herds</h1>
        <p className="text-sm text-muted-foreground">
          Main herds never mix — animals only leave for the temporary pens and come back.
        </p>
      </div>

      {loading && !herds ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">Main herds</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {main.map((h) => (
                <Link key={h.id} href={`/herds/${h.id}`}>
                  <Card className="rounded-xl transition-colors hover:border-primary/50">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">{h.name}</p>
                        <HerdTypeBadge type={h.type} />
                      </div>
                      <p className="mt-3 text-3xl font-semibold">{h.animal_count}</p>
                      <p className="text-xs text-muted-foreground">head of cattle</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">Temporary herds</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {temp.map((h) => (
                <Link key={h.id} href={`/herds/${h.id}`}>
                  <Card className="rounded-xl transition-colors hover:border-primary/50">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">{h.name}</p>
                        <HerdTypeBadge type={h.type} />
                      </div>
                      <p className="mt-3 text-3xl font-semibold">{h.animal_count}</p>
                      <p className="text-xs text-muted-foreground">head of cattle</p>
                      {h.notes && (
                        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{h.notes}</p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
