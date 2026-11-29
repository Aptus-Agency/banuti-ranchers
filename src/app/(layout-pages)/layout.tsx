
import AdminLayout from "@/components/layout/admin-layout"
import { Toaster } from "sonner"
export default function LayoutPages({
  children,
}: {
  children: React.ReactNode
}) {
  return (
      <AdminLayout>
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
        />
      </AdminLayout>
  )
}