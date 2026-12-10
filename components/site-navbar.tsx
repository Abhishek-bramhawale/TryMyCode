"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Menu } from "lucide-react"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { CreateJoinDialog } from "@/components/create-join-dialog"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

const LANDING_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#languages", label: "Languages" },
  {
    href: "https://github.com/Abhishek-bramhawale/trymycode",
    label: "GitHub",
    external: true,
  },
]

export function SiteNavbar({
  variant = "landing",
}: {
  variant?: "landing" | "app"
}) {
  const [scrolled, setScrolled] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogTab, setDialogTab] = useState<"create" | "join">("create")
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const openDialog = (tab: "create" | "join") => {
    setDialogTab(tab)
    setDialogOpen(true)
    setMobileOpen(false)
  }

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 md:px-6">
        <header
          className={cn(
            "pointer-events-auto flex h-14 w-full items-center justify-between gap-4 border border-border bg-background/70 px-4 backdrop-blur-xl transition-all duration-200 md:h-16 md:px-5",
            scrolled
              ? "max-w-[1100px] rounded-full shadow-lg shadow-black/20"
              : "max-w-[1200px] rounded-2xl md:rounded-full"
          )}
        >
          <div className="flex items-center gap-6">
            <Logo />
            {variant === "landing" && (
              <nav className="hidden items-center gap-5 md:flex">
                {LANDING_LINKS.map((link) =>
                  link.external ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  )
                )}
              </nav>
            )}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {variant === "landing" && (
              <>
                <Button variant="secondary" onClick={() => openDialog("join")}>
                  Join Room
                </Button>
                <Button onClick={() => openDialog("create")}>
                  Create Room
                </Button>
              </>
            )}
            {variant === "app" && (
              <>
                <Button variant="secondary" onClick={() => openDialog("create")}>
                  Create Room
                </Button>
                <Button variant="ghost" asChild>
                  <Link href="/">Home</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <div className="mt-8 flex flex-col gap-3">
                  {variant === "landing" &&
                    LANDING_LINKS.map((link) =>
                      link.external ? (
                        <a
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[15px] text-foreground"
                          onClick={() => setMobileOpen(false)}
                        >
                          {link.label}
                        </a>
                      ) : (
                        <a
                          key={link.href}
                          href={link.href}
                          className="text-[15px] text-foreground"
                          onClick={() => setMobileOpen(false)}
                        >
                          {link.label}
                        </a>
                      )
                    )}
                  <Button
                    variant="secondary"
                    className="mt-4"
                    onClick={() => openDialog("join")}
                  >
                    Join Room
                  </Button>
                  <Button onClick={() => openDialog("create")}>
                    Create Room
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </div>

      <CreateJoinDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultTab={dialogTab}
      />
    </>
  )
}
