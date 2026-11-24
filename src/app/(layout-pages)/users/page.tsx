"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Plus, UserX } from "lucide-react"

import { useApi } from "@/hooks/use-api"
import { useInvalidateAfter } from "@/lib/invalidation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { PageHeader } from "@/components/banuti/page-header"
import { canManageUsers, useAuth } from "@/store/auth.store"
import { api } from "@/lib/api"

type UserRow = {
  id: number
  name: string
  phone: string | null
  role: string
  username: string
  active: boolean
}

function AddUserDialog({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("worker")
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (!name || !username || !password) return toast.error("Name, username and password are required")
    setLoading(true)
    try {
      await api("/users", {
        method: "POST",
        body: JSON.stringify({ name, username, password, role, phone: phone || null }),
      })
      toast.success(`${name} added as ${role}`)
      setOpen(false)
      setName("")
      setUsername("")
      setPassword("")
      setPhone("")
      onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create user")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" /> Add user
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a user</DialogTitle>
          <DialogDescription>
            Only the owner manages users. Roles set what each person can do on the ranch.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Full name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label>Username</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label>Role</Label>
              <NativeSelect value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="worker">Farm worker</option>
                <option value="vet">Vet doctor</option>
                <option value="manager">Farm manager</option>
                <option value="owner">Owner</option>
              </NativeSelect>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Phone (optional)</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+256 …" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Saving…" : "Create user"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function UsersPage() {
  const me = useAuth((s) => s.user)
  const { data: users, loading } = useApi<UserRow[] | null>(canManageUsers(me?.role) ? "/users" : null)
  const invalidateAfter = useInvalidateAfter()

  const refreshUsers = () => invalidateAfter("user")

  async function toggleActive(u: UserRow) {
    try {
      await api(`/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !u.active }),
      })
      toast.success(u.active ? `${u.name} deactivated` : `${u.name} re-activated`)
      refreshUsers()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update")
    }
  }

  if (!canManageUsers(me?.role)) {
    return (
      <div>
        <PageHeader title="Users" />
        <p className="text-sm text-muted-foreground">Only the owner can manage users.</p>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Users"
        description="Owner has full control: add people, set their role, deactivate accounts."
      >
        <AddUserDialog onDone={refreshUsers} />
      </PageHeader>

      <div className="rounded-xl border">
        {loading && !users ? (
          <Skeleton className="m-4 h-24" />
        ) : (
          (users ?? []).map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {u.name}
                  {!u.active && <Badge variant="secondary">inactive</Badge>}
                </p>
                <p className="text-xs text-muted-foreground">
                  @{u.username}{u.phone ? ` · ${u.phone}` : ""}
                </p>
              </div>
              <Badge variant="outline" className="capitalize">{u.role}</Badge>
              {u.id !== me?.id && (
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => toggleActive(u)}>
                  <UserX className="size-3.5" /> {u.active ? "Deactivate" : "Re-activate"}
                </Button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
