"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  ArrowRight,
  Share2,
  Terminal,
  Users,
  Zap,
  Radio,
} from "lucide-react"
import { SiteNavbar } from "@/components/site-navbar"
import { SiteFooter } from "@/components/site-footer"
import { CreateJoinDialog } from "@/components/create-join-dialog"
import { ProductPreview } from "@/components/landing/product-preview"
import { ScrollReveal } from "@/components/landing/scroll-reveal"
import { FadeUp } from "@/components/landing/fade-up"
import { Button } from "@/components/ui/button"
import { PROGRAMMING_LANGUAGES } from "@/lib/constants"
import { cn } from "@/lib/utils"

const FEATURES = [
  {
    icon: Users,
    title: "Real-time collaboration",
    body: "Every keystroke syncs instantly across everyone in the room through Socket.IO.",
    span: true,
  },
  {
    icon: Zap,
    title: "Multi-language execution",
    body: "Run code with the Judge0 API and see output and error reports instantly.",
    span: false,
  },
  {
    icon: Radio,
    title: "Shared run output",
    body: "When one person runs code, the result is broadcast to the room—no duplicate API calls.",
    span: false,
  },
  {
    icon: Users,
    title: "Live presence",
    body: "See who's online and who's in the room at a glance, with remote caret awareness.",
    span: false,
  },
  {
    icon: Terminal,
    title: "Custom stdin and stdout",
    body: "Provide input to your program and inspect output and errors side by side.",
    span: false,
  },
  {
    icon: Share2,
    title: "Instant rooms",
    body: "Create a room, share the 6-character code, start coding. No sign-up.",
    span: true,
  },
]

const STEPS = [
  {
    n: "01",
    title: "Create a room",
    body: "Open a shared workspace in one click. No account required.",
  },
  {
    n: "02",
    title: "Share the code",
    body: "Send the 6-character room ID so teammates can join instantly.",
  },
  {
    n: "03",
    title: "Code and run together",
    body: "Edit live, execute with Judge0, and see the same output in every client.",
  },
]

function SpotlightCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "spotlight-card rounded-3xl border border-border bg-surface p-6 transition-colors hover:border-border-strong md:p-8",
        className
      )}
      onMouseMove={(e) => {
        const el = e.currentTarget
        const rect = el.getBoundingClientRect()
        el.style.setProperty("--x", `${e.clientX - rect.left}px`)
        el.style.setProperty("--y", `${e.clientY - rect.top}px`)
      }}
    >
      {children}
    </div>
  )
}

function LandingPageInner() {
  const searchParams = useSearchParams()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogTab, setDialogTab] = useState<"create" | "join">("create")

  useEffect(() => {
    if (searchParams.get("join") === "1") {
      setDialogTab("join")
      setDialogOpen(true)
    }
  }, [searchParams])

  const open = (tab: "create" | "join") => {
    setDialogTab(tab)
    setDialogOpen(true)
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_55%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)] opacity-40"
      />

      <SiteNavbar />

      <main className="relative pt-28 md:pt-32">
        <section className="container-page">
          <FadeUp className="mx-auto max-w-[820px] text-center">
            <div className="mb-6 inline-flex items-center rounded-full border border-border bg-foreground/5 px-3 py-1 text-xs font-medium text-muted-foreground">
              Real-time · Multi-language · Shared rooms
            </div>
            <h1 className="headline-hero">
              <span className="text-foreground">Code together.</span>
              <br />
              <span className="text-muted-foreground">Run it instantly.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-[560px] text-lg text-muted-foreground md:text-xl">
              A real-time collaborative code editor. Write, run and debug
              together in one shared room, with live sync and multi-language
              execution.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="group min-w-[180px]" onClick={() => open("create")}>
                Create a room
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="min-w-[180px]"
                onClick={() => open("join")}
              >
                Join with a code
              </Button>
            </div>
          </FadeUp>

          <FadeUp delay={0.1}>
            <ProductPreview />
          </FadeUp>
        </section>

        <section className="container-page py-16 md:py-20">
          <p className="text-center text-sm text-subtle">
            Built with Next.js · TypeScript · Socket.IO · Judge0 · Tailwind CSS
          </p>
        </section>

        <ScrollReveal />

        <section id="features" className="container-page py-24 md:py-32">
          <FadeUp className="mx-auto mb-14 max-w-3xl text-center">
            <p className="eyebrow mb-4">Features</p>
            <h2 className="headline-section text-foreground">
              Everything you need to code together
            </h2>
          </FadeUp>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <FadeUp
                key={f.title}
                delay={i * 0.05}
                className={cn(f.span && "md:col-span-2 lg:col-span-2")}
              >
                <SpotlightCard className="h-full">
                  <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-foreground/5">
                    <f.icon className="h-4 w-4 text-foreground" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg font-medium tracking-tight text-foreground md:text-xl">
                    {f.title}
                  </h3>
                  <p className="mt-2 max-w-prose text-[15px] text-muted-foreground">
                    {f.body}
                  </p>
                </SpotlightCard>
              </FadeUp>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="container-page py-24 md:py-32">
          <FadeUp className="mx-auto mb-14 max-w-3xl text-center">
            <p className="eyebrow mb-4">Workflow</p>
            <h2 className="headline-section text-foreground">
              From idea to running code in three steps.
            </h2>
          </FadeUp>
          <div className="relative mx-auto max-w-2xl">
            <div className="absolute bottom-6 left-[1.15rem] top-6 w-px bg-border md:left-1/2 md:-translate-x-px" />
            <ol className="space-y-10">
              {STEPS.map((step, i) => (
                <FadeUp key={step.n} delay={i * 0.08}>
                  <li className="relative grid gap-4 pl-12 md:grid-cols-[1fr_1fr] md:gap-10 md:pl-0">
                    <div
                      className={cn(
                        "absolute left-0 top-1 flex h-9 w-9 rotate-45 items-center justify-center border border-border bg-surface md:left-1/2 md:-translate-x-1/2",
                      )}
                    >
                      <span className="-rotate-45 font-mono text-xs text-muted-foreground">
                        {step.n}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "md:pr-12",
                        i % 2 === 1 && "md:col-start-2 md:pl-12 md:pr-0"
                      )}
                    >
                      <h3 className="text-xl font-medium tracking-tight">
                        <span className="text-foreground">{step.title.split(" ")[0]}</span>{" "}
                        <span className="text-muted-foreground">
                          {step.title.split(" ").slice(1).join(" ")}
                        </span>
                      </h3>
                      <p className="mt-2 text-[15px] text-muted-foreground">
                        {step.body}
                      </p>
                    </div>
                  </li>
                </FadeUp>
              ))}
            </ol>
          </div>
        </section>

        <section id="languages" className="container-page py-24 md:py-32">
          <FadeUp className="mx-auto mb-10 max-w-3xl text-center">
            <p className="eyebrow mb-4">Languages</p>
            <h2 className="headline-section text-foreground">
              Run what you write.
            </h2>
          </FadeUp>
          <FadeUp className="flex flex-wrap items-center justify-center gap-2">
            {PROGRAMMING_LANGUAGES.map((lang) => (
              <span
                key={lang.id}
                className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted-foreground"
              >
                {lang.name}
              </span>
            ))}
          </FadeUp>
        </section>

        <section className="container-page pb-8 pt-8">
          <FadeUp>
            <div className="rounded-3xl border border-border bg-[linear-gradient(180deg,var(--surface-elevated),var(--surface))] px-8 py-16 text-center md:px-16">
              <h2 className="headline-section text-foreground">
                Start a room in seconds.
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[15px] text-muted-foreground">
                No sign-up. Share a code and start collaborating.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button size="lg" className="group" onClick={() => open("create")}>
                  Create Room
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => open("join")}
                >
                  Join with a code
                </Button>
              </div>
            </div>
          </FadeUp>
        </section>

        <SiteFooter />
      </main>

      <CreateJoinDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultTab={dialogTab}
      />
    </div>
  )
}

export default function LandingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LandingPageInner />
    </Suspense>
  )
}
