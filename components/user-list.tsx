"use client"

import { useStore } from "@/store/use-store"
import { User } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

export function UserList({ className }: { className?: string }) {
  const { currentRoom, user } = useStore()

  if (!currentRoom) return null

  return (
    <ScrollArea className={cn("h-full", className)}>
      <div className="space-y-1 p-3">
        {currentRoom.users.map((userItem) => (
          <div
            key={userItem.id}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-foreground/[0.03]"
          >
            <div
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: userItem.color }}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-foreground">
                  {userItem.name}
                </span>
                {userItem.id === user?.id && (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    You
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {userItem.isTyping ? "Typing…" : "Online"}
              </p>
            </div>
          </div>
        ))}

        {currentRoom.users.length === 0 && (
          <div className="px-3 py-10 text-center text-muted-foreground">
            <User className="mx-auto mb-2 h-8 w-8 opacity-40" strokeWidth={1.5} />
            <p className="text-sm">No users online</p>
          </div>
        )}
      </div>
    </ScrollArea>
  )
}
