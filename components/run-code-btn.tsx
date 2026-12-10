"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useStore } from "@/store/use-store"
import { Play, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { emitExecutionResult, emitExecutionStart } from "@/lib/socket"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

export function RunCodeButton({
  className,
  showShortcut = true,
}: {
  className?: string
  showShortcut?: boolean
}) {
  const { currentRoom, user, updateRoomOutput, setRoomRunning } = useStore()
  const [isRunning, setIsRunning] = useState(false)

  const handleRunCode = useCallback(async () => {
    if (!currentRoom || !user) return
    if (isRunning || currentRoom.isRunning || !currentRoom.code) return

    setIsRunning(true)
    setRoomRunning(true)
    updateRoomOutput("")
    toast.message("Executing…")

    emitExecutionStart(currentRoom.id, {
      userId: user.id,
      userName: user.name,
    })

    try {
      const response = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceCode: currentRoom.code,
          language: currentRoom.language,
          stdin: currentRoom.input,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to execute code")
      }

      const result = await response.json()
      const error = result.error || null
      const output = result.output || ""

      if (error) {
        updateRoomOutput(`Error: ${error}`)
        toast.error(`Execution failed: ${error}`)
      } else {
        updateRoomOutput(output)
        toast.success("Code executed")
      }

      emitExecutionResult(currentRoom.id, {
        userId: user.id,
        userName: user.name,
        output,
        error,
      })
    } catch (error) {
      console.error("Code execution error:", error)
      const failMsg =
        "Error: Failed to execute code. Please check your code and try again."
      updateRoomOutput(failMsg)
      toast.error("Failed to execute code")
      emitExecutionResult(currentRoom.id, {
        userId: user.id,
        userName: user.name,
        output: failMsg,
        error: "Failed to execute code",
      })
    } finally {
      setIsRunning(false)
      setRoomRunning(false)
    }
  }, [currentRoom, user, isRunning, setRoomRunning, updateRoomOutput])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        handleRunCode()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [handleRunCode])

  const busy = isRunning || !!currentRoom?.isRunning

  return (
    <Button
      onClick={handleRunCode}
      disabled={busy || !currentRoom?.code}
      className={cn("gap-2", className)}
      aria-label={busy ? "Running code" : "Run code"}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Play className="h-4 w-4" strokeWidth={1.75} />
      )}
      <span>{busy ? "Running…" : "Run"}</span>
      {showShortcut && !busy && (
        <Kbd className="ml-1 hidden border-primary-foreground/20 bg-transparent text-primary-foreground/70 sm:inline-flex">
          ⌘↵
        </Kbd>
      )}
    </Button>
  )
}
