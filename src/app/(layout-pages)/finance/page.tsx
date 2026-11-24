"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Plus, Undo2 } from "lucide-react"

import { useApi, useInvalidate } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/banuti/page-header"
import { api, formatUGX, formatDate, serverTodayISO } from "@/lib/api"
import { canRecordSales, useAuth } from "@/store/auth.store"

type Sale = {
  id: number
  animal_tag: string | null
  buyer: string
  price_ugx: number
  date: string
  voided: boolean
}
type Expense = {
  id: number
  category: string
  amount_ugx: number
  date: string
  description: string | null
  voided: boolean
}
type Financial = { revenue_ugx: number; expenses_ugx: number; net_ugx: number }

function RecordExpenseDialog({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState("feed")
  const [amount, setAmount] = useState("")
  const [when, setWhen] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && !when) serverTodayISO().then(setWhen)
  }, [open, when])

  async function submit() {
    const amountNum = Number(amount)
    if (!amountNum || amountNum <= 0) return toast.error("Enter a valid amount")
    setLoading(true)
    try {
      await api("/finance/expenses", {
        method: "POST",
        body: JSON.stringify({
          category,
          amount_ugx: amountNum,
          date: when,
          description: description || null,
        }),
      })
      toast.success("Expense recorded")
      setOpen(false)
      setAmount("")
      setDescription("")
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" /> Record expense
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record expense</DialogTitle>
          <DialogDescription>Feeds, vet medicine, labor, transport — it lands on the report instantly.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Category</Label>
              <NativeSelect value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="feed">Feed</option>
                <option value="vet_meds">Vet & Meds</option>
                <option value="labor">Labor</option>
                <option value="transport">Transport</option>
                <option value="other">Other</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label>Amount (UGX)</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Date</Label>
            <Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Description (optional)</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function FinancePage() {
  const role = useAuth((s) => s.user?.role)
  const canSell = canRecordSales(role)
  const { data: financial } = useApi<Financial>(canSell ? "/reports/financial?months=6" : null)
  const { data: sales } = useApi<Sale[]>("/finance/sales")
  const { data: expenses } = useApi<Expense[]>("/finance/expenses")
  const invalidate = useInvalidate()

  // every financial write updates money reports and the dashboard at once
  const afterMoneyChange = () => invalidate("/finance", "/reports", "/dashboard", "/alerts", "/animals")

  async function voidSale(id: number, tag: string | null) {
    if (!window.confirm(`Void the sale of ${tag}? The animal returns to FOR_SALE — history stays intact.`)) return
    try {
      await api(`/finance/sales/${id}/void`, { method: "POST" })
      toast.success("Sale voided — records corrected")
      afterMoneyChange()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to void")
    }
  }

  return (
    <div>
      <PageHeader
        title="Sales & Expenses"
        description="Revenue captured from selling cows, and every shilling spent to run the ranch."
      >
        <RecordExpenseDialog onDone={afterMoneyChange} />
      </PageHeader>

      {canSell && (
        <div className="mb-6 grid gap-4 md:grid-cols-3">
          {financial ? (
            [
              { label: "Revenue (6 months)", value: financial.revenue_ugx, positive: true },
              { label: "Expenses (6 months)", value: financial.expenses_ugx, positive: false },
              { label: "Net", value: financial.net_ugx, positive: financial.net_ugx >= 0 },
            ].map((k) => (
              <Card key={k.label} className="rounded-xl">
                <CardContent className="p-5">
                  <p className={"text-2xl font-semibold " + (k.positive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
                    {formatUGX(k.value)} <span className="text-xs font-normal text-muted-foreground">UGX</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{k.label}</p>
                </CardContent>
              </Card>
            ))
          ) : (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
          )}
        </div>
      )}

      <Tabs defaultValue={canSell ? "sales" : "expenses"}>
        {canSell && (
          <TabsList className="mb-4">
            <TabsTrigger value="sales">Sales</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
          </TabsList>
        )}

        {canSell && (
          <TabsContent value="sales">
            <div className="rounded-xl border">
              <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                <span>Animal</span>
                <span>Buyer</span>
                <span className="w-24 text-right">Price</span>
                <span className="w-24 text-right">Date</span>
              </div>
              {sales?.length ? (
                sales.map((s) => (
                  <div
                    key={s.id}
                    className={"grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b px-4 py-3 text-sm last:border-0 " + (s.voided ? "opacity-50" : "")}
                  >
                    <span className="font-medium">
                      {s.animal_tag} {s.voided && <span className="text-xs text-red-500">(voided)</span>}
                    </span>
                    <span>{s.buyer}</span>
                    <span className="w-24 text-right font-medium">{formatUGX(s.price_ugx)}</span>
                    <span className="flex w-24 items-center justify-end gap-2 text-xs text-muted-foreground">
                      {formatDate(s.date)}
                      {canSell && !s.voided && (
                        <button title="Void" onClick={() => voidSale(s.id, s.animal_tag)} className="hover:text-destructive">
                          <Undo2 className="size-3.5" />
                        </button>
                      )}
                    </span>
                  </div>
                ))
              ) : (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">No sales recorded yet.</p>
              )}
            </div>
          </TabsContent>
        )}

        <TabsContent value="expenses">
          <div className="rounded-xl border">
            <div className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
              <span className="w-24">Category</span>
              <span>Description</span>
              <span className="w-24 text-right">Amount</span>
              <span className="w-24 text-right">Date</span>
            </div>
            {expenses?.length ? (
              expenses.map((e) => (
                <div
                  key={e.id}
                  className={"grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 border-b px-4 py-3 text-sm last:border-0 " + (e.voided ? "opacity-50" : "")}
                >
                  <span className="w-24 capitalize">{e.category.replace("_", "/")}</span>
                  <span>{e.description || "—"}</span>
                  <span className="w-24 text-right font-medium">{formatUGX(e.amount_ugx)}</span>
                  <span className="w-24 text-right text-xs text-muted-foreground">{formatDate(e.date)}</span>
                </div>
              ))
            ) : (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">No expenses recorded yet.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
