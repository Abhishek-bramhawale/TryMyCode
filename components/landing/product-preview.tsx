export function ProductPreview() {
  return (
    <div className="relative mx-auto mt-16 max-w-5xl overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_0_80px_-20px_rgba(255,255,255,0.15)] dark:shadow-[0_0_80px_-20px_rgba(255,255,255,0.12)]">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
        <span className="ml-3 rounded-full border border-border bg-foreground/5 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
          Room: KYHH59
        </span>
      </div>
      <div className="grid md:grid-cols-[1fr_200px]">
        <div className="relative border-b border-border p-5 font-mono text-[13px] leading-relaxed text-muted-foreground md:border-b-0 md:border-r">
          <pre className="overflow-x-auto whitespace-pre">{`function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log(fibonacci(10));`}</pre>
          <span className="absolute left-[12.5rem] top-[2.75rem] inline-flex items-center">
            <span className="h-4 w-0.5 animate-pulse bg-accent" />
            <span className="ml-1 rounded bg-accent px-1.5 py-0.5 text-[10px] text-white">
              Aarav
            </span>
          </span>
          <span className="absolute left-[9rem] top-[6.5rem] inline-flex items-center">
            <span
              className="h-4 w-0.5 animate-pulse bg-success"
              style={{ animationDelay: "0.4s" }}
            />
            <span className="ml-1 rounded bg-success px-1.5 py-0.5 text-[10px] text-black">
              Meera
            </span>
          </span>
          <div className="mt-6 rounded-xl border border-border bg-background/60 p-3">
            <p className="mb-1 text-[11px] uppercase tracking-wider text-subtle">
              Output
            </p>
            <p className="font-mono text-sm text-foreground">55</p>
          </div>
        </div>
        <div className="hidden p-4 md:block">
          <p className="mb-3 text-xs font-medium text-subtle">Participants</p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-xs text-accent">
                A
              </span>
              Aarav
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-success/20 text-xs text-success">
                M
              </span>
              Meera
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
