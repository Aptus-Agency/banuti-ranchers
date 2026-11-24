"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, Megaphone } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api } from "@/lib/api"
import { CurrentUser, useAuth } from "@/store/auth.store"

type LoginResponse = { access_token: string; token_type: string; user: CurrentUser }

export default function BasicLoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const setAuth = useAuth((s) => s.setAuth)
  const token = useAuth((s) => s.token)

  useEffect(() => {
    if (token) router.replace("/dashboard")
  }, [token, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      })
      setAuth(res.access_token, res.user)
      toast.success(`Welcome, ${res.user.name}`)
      router.replace("/dashboard")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col isolate bg-background/0 text-foreground">
      {/* Background texture — muted */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[460px] w-[680px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-muted-foreground/10 blur-3xl" />
        <div className="absolute right-[12%] bottom-0 h-[320px] w-[320px] translate-y-1/3 rounded-full bg-muted-foreground/10 blur-3xl" />

        <svg className="absolute inset-0 h-full w-full opacity-[0.1] dark:opacity-[0.05]">
          <filter id="auth4-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#auth4-grain)" />
        </svg>

        <div className="absolute inset-0 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:40px_40px]" />
      </div>

      {/* Header */}
      <header className="flex flex-col items-center justify-between gap-4 px-8 py-6 md:flex-row">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground text-background">
            <Megaphone className="size-5" />
          </div>
          <span className="text-lg font-semibold">Banuti Ranchers</span>
        </div>

        <div className="text-sm text-muted-foreground">Aswa Ranch · Gulu</div>
      </header>

      {/* Main */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-10">
        <div className="w-full max-w-md rounded-xl border border-border/60 bg-card/80 p-8 shadow-xl backdrop-blur-lg">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Ranch records, in one place.
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Sign in to manage herds, movements, sales and farm finances.
            </p>
          </div>

          {/* Username + password form */}
          <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="grid gap-1.5">
              <Label htmlFor="username" className="text-sm font-medium">
                Username
              </Label>

              <Input
                id="username"
                type="text"
                placeholder="e.g. owner"
                autoComplete="username"
                className="h-9 bg-background px-3"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
              </div>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="h-9 pr-9 bg-background px-3"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="mt-1 h-9 bg-linear-to-r from-emerald-600 to-emerald-500 text-white"
            >
              {loading ? "Signing in…" : "Sign in"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          {/* Demo credentials helper */}
          <div className="mt-6 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
            <p className="mb-1.5 font-medium text-foreground">Demo accounts</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              <span>owner / owner123</span>
              <span>manager / manager123</span>
              <span>vet / vet123</span>
              <span>worker / worker123</span>
            </div>
          </div>
        </div>
      </main>

      <footer className="flex flex-col items-center gap-2 px-4 pb-8 text-center">
        <p className="text-sm text-muted-foreground">
          Banuti Ranchers Management System — demo showcase
        </p>
      </footer>
    </div>
  )
}
