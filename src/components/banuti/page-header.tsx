"use client"

import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-2 md:flex-row md:items-center md:justify-between", className)}>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

const VARIANT_CLASSES: Record<string, string> = {
  ACTIVE: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  IN_SICKBAY: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  FOR_SALE: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  SOLD: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
  DECEASED: "bg-zinc-500/15 text-zinc-500 border-zinc-500/30",
  MISSING: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[status] ?? "bg-muted text-muted-foreground border-border"
      )}
    >
      {status.replace("_", " ")}
    </span>
  )
}

export function HerdTypeBadge({ type }: { type: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        type === "MAIN"
          ? "bg-primary/15 text-primary border-primary/30"
          : "bg-secondary text-secondary-foreground border-border"
      )}
    >
      {type === "MAIN" ? "Main herd" : "Temporary"}
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    severity === "HIGH"
      ? "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
      : severity === "MEDIUM"
        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
        : "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30"
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", cls)}>
      {severity}
    </span>
  )
}
