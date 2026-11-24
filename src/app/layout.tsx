import type { Metadata, Viewport } from "next"
import "./globals.css"
import { Inter } from "next/font/google"
import { ThemeProvider } from "@/providers/theme-provider"
import UIThemeProvider from "@/providers/ui-theme-provider"
import { QueryProvider } from "@/providers/query-provider"
// src/app/layout.tsx
import { TooltipProvider } from "@/components/ui/tooltip"

const themeScript = `
(function () {
  var root = document.documentElement;
  try {
    var t = localStorage.getItem("theme") || "dark";
    var resolved = t === "system"
      ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : t;

    var ui = "dark-blue";
    var raw = localStorage.getItem("ui-theme");
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.state && typeof parsed.state.theme === "string") {
        ui = parsed.state.theme;
      }
    }

    root.classList.remove("light", "dark");
    root.classList.add(resolved);
    if (ui) root.classList.add(ui);
  } catch (e) {
    root.classList.add("dark", "dark-blue");
  }
})();
`

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "Banuti Ranchers — Aswa Ranch System",
    template: "%s | Banuti Ranchers",
  },

  description:
    "Herd records, movements, sales and farm finances for Banuti Ranchers — Aswa Ranch, Gulu.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#10b981",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.boxicons.com/fonts/basic/boxicons.min.css"
        />
      </head>
      <body className={`${inter.className} antialiased`}>
        <ThemeProvider defaultTheme="dark">
          <UIThemeProvider>
            <QueryProvider>
              <TooltipProvider delayDuration={0}>{children}</TooltipProvider>
            </QueryProvider>
          </UIThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
