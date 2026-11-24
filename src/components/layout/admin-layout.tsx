"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { AppSidebar } from "@/components/app-sidebar"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/store/auth.store"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  const token = useAuth((s) => s.token)
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  // Responsive sidebar
  useEffect(() => {
    const handleResize = () => setOpen(window.innerWidth >= 1024)
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  useEffect(() => setMounted(true), [])

  // Auth guard — back to login when no session (after zustand rehydration)
  const ready = mounted
  useEffect(() => {
    if (ready && !token) router.replace("/auth/basic/login")
  }, [ready, token, router])

  if (!ready || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="size-10 rounded-xl" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
    )
  }

  return (
    <SidebarProvider open={open} onOpenChange={setOpen}>
      <AppSidebar />
      <SidebarInset>
        <Header />
        <div className="flex flex-1 flex-col p-4">{children}</div>
        <Footer />
      </SidebarInset>
    </SidebarProvider>
  )
}
