"use client"

import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, CircleDot } from "lucide-react"

import { useApi } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/banuti/page-header"
import { formatDate } from "@/lib/api"

type Animal = {
  id: number
  tag_no: string
  breed: string
  sex: string
  dob: string | null
  purpose: string
  source: string
  acquired_at: string
  status: string
  current_herd_id: number | null
  current_herd_name: string | null
  notes: string | null
}

type TimelineEvent = { date: string; kind: string; detail: string }

const KIND_COLORS: Record<string, string> = {
  movement: "text-sky-500",
  birth: "text-emerald-500",
  health: "text-red-500",
  sale: "text-amber-500",
  purchase: "text-purple-500",
  death: "text-zinc-500",
}

export default function AnimalProfilePage() {
  const params = useParams<{ id: string }>()
  const animalId = params.id
  const { data: animal, loading } = useApi<Animal>(animalId ? `/animals/${animalId}` : null)
  const { data: events } = useApi<TimelineEvent[]>(animalId ? `/animals/${animalId}/timeline` : null)

  return (
    <div>
      <Link href="/animals">
        <Button variant="ghost" size="sm" className="mb-2 -ml-2">
          <ArrowLeft className="size-4" /> All animals
        </Button>
      </Link>

      {loading && !animal ? (
        <Skeleton className="mb-6 h-24 rounded-xl" />
      ) : animal ? (
        <Card className="mb-6 rounded-xl">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">{animal.tag_no}</h1>
                <StatusBadge status={animal.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {animal.breed} · {animal.sex === "F" ? "Female" : "Male"} · {animal.purpose}
                {animal.dob ? ` · born ${formatDate(animal.dob)}` : ""} · source {animal.source.toLowerCase()}
              </p>
              {animal.notes && <p className="mt-1 text-xs text-muted-foreground">{animal.notes}</p>}
            </div>
            <div className="text-sm text-muted-foreground">
              Currently in{" "}
              {animal.current_herd_id ? (
                <Link href={`/herds/${animal.current_herd_id}`} className="font-medium text-foreground hover:text-primary">
                  {animal.current_herd_name}
                </Link>
              ) : (
                <span className="font-medium text-foreground">no herd (left the ranch)</span>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Full record — every event on this animal</CardTitle>
        </CardHeader>
        <CardContent>
          {!events ? (
            <Skeleton className="h-40 w-full" />
          ) : events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events recorded yet.</p>
          ) : (
            <ol className="relative space-y-4 border-l border-border/70 pl-6">
              {events.map((e, i) => (
                <li key={i} className="relative">
                  <CircleDot
                    className={`absolute -left-[29px] top-0.5 size-4 bg-background ${KIND_COLORS[e.kind] ?? "text-muted-foreground"}`}
                  />
                  <p className="text-xs text-muted-foreground">
                    {formatDate(e.date)} · {e.kind.charAt(0).toUpperCase() + e.kind.slice(1)}
                  </p>
                  <p className="text-sm">{e.detail}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
