"use client"

import { NativeSelect } from "@/components/ui/native-select"

export type AnimalLite = {
  id: number
  tag_no: string
  breed: string
  sex: string
  status: string
  current_herd_id: number | null
  current_herd_name: string | null
}

export type HerdOption = { id: number; name: string; type: string }

/** Select an animal, optionally restricted to the given statuses. */
export function AnimalSelect({
  value,
  onChange,
  animals,
  statuses,
  placeholder = "Select animal…",
}: {
  value: string
  onChange: (value: string) => void
  animals: AnimalLite[]
  statuses?: string[]
  placeholder?: string
}) {
  const list = (animals ?? []).filter((a) => !statuses || statuses.includes(a.status))
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {list.map((a) => (
        <option key={a.id} value={a.id}>
          {a.tag_no} — {a.breed} · {a.sex === "F" ? "F" : "M"} · {a.current_herd_name ?? "no herd"}
        </option>
      ))}
    </NativeSelect>
  )
}

/** Select a herd (all herds by default). */
export function HerdSelect({
  value,
  onChange,
  herds,
  types,
  placeholder = "Select herd…",
}: {
  value: string
  onChange: (value: string) => void
  herds: HerdOption[]
  types?: string[]
  placeholder?: string
}) {
  const list = (herds ?? []).filter((h) => !types || types.includes(h.type))
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {list.map((h) => (
        <option key={h.id} value={h.id}>
          {h.name}
        </option>
      ))}
    </NativeSelect>
  )
}
