"use client"

import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { useApi, useInvalidate } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { HerdTypeBadge, PageHeader, StatusBadge } from "@/components/banuti/page-header"
import { HeadCountDialog } from "@/components/banuti/herd-count-dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type Herd = { id: number; name: string; type: string; notes: string | null }
type Animal = {
  id: number
  tag_no: string
  breed: string
  sex: string
  status: string
  purpose: string
  current_herd_name: string | null
}

export default function HerdDetailPage() {
  const params = useParams<{ id: string }>()
  const herdId = params.id
  const { data: herd, loading: herdLoading } = useApi<Herd>(herdId ? `/herds/${herdId}` : null)
  const { data: animals, loading } = useApi<Animal[]>(
    herdId ? `/animals?herd_id=${herdId}&live_only=true` : null
  )
  const invalidate = useInvalidate()

  // recording a (mis)count affects the alerts list, dashboard and the counts history
  const onCountRecorded = () =>
    invalidate(
      "/counts",
      "/alerts",
      "/dashboard",
      "/herds",
      "/animals",
      herdId ? `/herds/${herdId}` : "/herds/"
    )

  return (
    <div>
      <Link href="/herds">
        <Button variant="ghost" size="sm" className="mb-2 -ml-2">
          <ArrowLeft className="size-4" /> All herds
        </Button>
      </Link>

      {herdLoading && !herd ? (
        <Skeleton className="mb-6 h-16 rounded-xl" />
      ) : (
        <PageHeader
          title={herd?.name ?? "Herd"}
          description={herd?.notes ?? undefined}
        >
          {herd && <HerdTypeBadge type={herd.type} />}
          {herd && (
            <HeadCountDialog
              herdId={herd.id}
              herdName={herd.name}
              expectedCount={animals?.length ?? 0}
              onDone={onCountRecorded}
            />
          )}
        </PageHeader>
      )}

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tag</TableHead>
              <TableHead>Breed</TableHead>
              <TableHead>Sex</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && !animals ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <Skeleton className="h-6 w-full" />
                </TableCell>
              </TableRow>
            ) : animals && animals.length > 0 ? (
              animals.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Link href={`/animals/${a.id}`} className="font-medium hover:text-primary hover:underline">
                      {a.tag_no}
                    </Link>
                  </TableCell>
                  <TableCell>{a.breed}</TableCell>
                  <TableCell>{a.sex === "F" ? "Female" : "Male"}</TableCell>
                  <TableCell className="capitalize">{a.purpose}</TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  No animals in this herd right now.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
