import Link from "next/link"
import { cn } from "@/lib/utils"

export function Logo({
  className,
  href = "/",
}: {
  className?: string
  href?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 text-[16px] font-semibold tracking-tight text-foreground",
        className
      )}
    >
      <span className="font-mono text-[15px] text-muted-foreground">{`</>`}</span>
      <span>TryMyCode</span>
    </Link>
  )
}
