"use client"

import {
  Baby,
  Calculator,
  Landmark,
  PieChart,
  Skull,
  Syringe,
  TrendingUp,
  Wheat,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"

type CatalogueItem = {
  title: string
  description: string
  icon: LucideIcon
}

/**
 * Showcase grid of the reports planned for the full system.
 * These are demo placeholders — cards look and hover like clickable
 * entries; clicking confirms the report is planned, nothing opens.
 */
const CATALOGUE: CatalogueItem[] = [
  {
    title: "Herd Composition Report",
    description: "Breed, sex & purpose breakdown per herd, with age bands.",
    icon: PieChart,
  },
  {
    title: "Herd Performance Report",
    description: "Weight gain and productivity per herd, month over month.",
    icon: TrendingUp,
  },
  {
    title: "Farm Yield Report",
    description: "Overall output of the ranch — herd growth against targets.",
    icon: Wheat,
  },
  {
    title: "Mortality & Morbidity Report",
    description: "Deaths and illness incidents by cause, herd and season.",
    icon: Skull,
  },
  {
    title: "Vaccination & Treatment Schedule",
    description: "Compliance tracking for vaccination and treatment programs.",
    icon: Syringe,
  },
  {
    title: "Calving & Pregnancy Rate Report",
    description: "Conception, calving intervals and pregnancy rates per herd.",
    icon: Baby,
  },
  {
    title: "Birth Rate Report",
    description: "Calves born per breeding female, by herd and season.",
    icon: Baby,
  },
  {
    title: "Cost per Head & Gross Margin",
    description: "Rearing cost per animal against market value and margin.",
    icon: Calculator,
  },
  {
    title: "Profit & Loss Statement",
    description: "Ranch-wide income and expense statement, period on period.",
    icon: Landmark,
  },
]

export function ReportCatalogue() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {CATALOGUE.map((item) => (
        <Card
          key={item.title}
          className="group cursor-pointer rounded-xl transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
          onClick={() => toast(`${item.title} — planned for the full build`)}
        >
          <CardContent className="flex h-full flex-col gap-3 p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:bg-primary/10 group-hover:text-primary">
              <item.icon className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-tight">{item.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
            </div>
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Planned
              </span>
              <span className="text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                View →
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
