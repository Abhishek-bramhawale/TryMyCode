import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { HydrationProvider } from "@/components/hydration-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "TryMyCode | Real-time collaborative code editor",
  description:
    "A real-time collaborative code editor. Write, run and debug together in one shared room with live sync and multi-language execution.",
  openGraph: {
    title: "TryMyCode | Real-time collaborative code editor",
    description:
      "Write, run and debug together in one shared room with live sync and multi-language execution.",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans antialiased`}
      >
        <ThemeProvider>
          <HydrationProvider>
            <TooltipProvider delayDuration={200}>
              {children}
              <Toaster position="bottom-right" richColors={false} />
            </TooltipProvider>
          </HydrationProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
