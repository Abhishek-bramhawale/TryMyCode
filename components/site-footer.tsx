import { Github } from "lucide-react"
import { Logo } from "@/components/logo"
import { Separator } from "@/components/ui/separator"

export function SiteFooter() {
  return (
    <footer className="container-page pb-16 pt-8">
      <div className="rounded-3xl border border-border bg-surface p-8 md:p-10">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-[15px] text-muted-foreground">
              Real-time collaborative code editing with multi-language execution
              in shared rooms.
            </p>
          </div>
          <div>
            <p className="eyebrow mb-4">Product</p>
            <ul className="space-y-2 text-[15px] text-muted-foreground">
              <li>
                <a href="#features" className="hover:text-foreground">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-foreground">
                  How it works
                </a>
              </li>
              <li>
                <a href="#languages" className="hover:text-foreground">
                  Languages
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Project</p>
            <ul className="space-y-2 text-[15px] text-muted-foreground">
              <li>
                <a
                  href="https://try-my-code-omega.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  Live Demo
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Abhishek-bramhawale/trymycode"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-subtle">
            © 2026 TryMyCode. Built by Abhishek Bramhawale.
          </p>
          <a
            href="https://github.com/Abhishek-bramhawale/trymycode"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub repository"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:text-foreground"
          >
            <Github className="h-4 w-4" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </footer>
  )
}
