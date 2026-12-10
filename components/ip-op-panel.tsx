"use client"

import { useStore } from "@/store/use-store"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { emitInputChange } from "@/lib/socket"
import { cn } from "@/lib/utils"

export function InputOutputPanel({ className }: { className?: string }) {
  const { currentRoom, updateRoomInput, updateRoomOutput } = useStore()

  const handleInputChange = (value: string) => {
    if (!currentRoom) return
    updateRoomInput(value)
    emitInputChange(currentRoom.id, value)
  }

  if (!currentRoom) return null

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <Tabs defaultValue="output" className="flex h-full flex-col gap-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <TabsList className="h-8">
            <TabsTrigger value="input" className="px-3 text-xs">
              Input
            </TabsTrigger>
            <TabsTrigger value="output" className="px-3 text-xs">
              Output
            </TabsTrigger>
          </TabsList>
          {currentRoom.isRunning && (
            <span className="text-xs text-muted-foreground">Running…</span>
          )}
        </div>

        <TabsContent
          value="input"
          className="mt-0 flex-1 overflow-hidden p-0 data-[state=inactive]:hidden"
        >
          <Textarea
            placeholder="stdin — enter program input…"
            value={currentRoom.input}
            onChange={(e) => handleInputChange(e.target.value)}
            className="h-full min-h-[120px] resize-none rounded-none border-0 bg-transparent font-mono text-sm focus-visible:ring-0"
            aria-label="Program input"
          />
        </TabsContent>

        <TabsContent
          value="output"
          className="mt-0 flex-1 overflow-hidden p-0 data-[state=inactive]:hidden"
        >
          <Textarea
            placeholder="stdout will appear here…"
            value={currentRoom.output}
            onChange={(e) => updateRoomOutput(e.target.value)}
            className="h-full min-h-[120px] resize-none rounded-none border-0 bg-transparent font-mono text-sm text-muted-foreground focus-visible:ring-0"
            readOnly
            aria-label="Program output"
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
