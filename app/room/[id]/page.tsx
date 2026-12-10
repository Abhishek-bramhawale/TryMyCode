"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Copy,
  Users,
  Code,
  LogOut,
  MoreHorizontal,
  PanelRight,
} from "lucide-react"
import { useStore } from "@/store/use-store"
import { copyToClipboard } from "@/lib/utils"
import { CodeEditor } from "@/components/CodeEditor"
import { UserList } from "@/components/user-list"
import { LanguageSelector } from "@/components/language-selector"
import { RunCodeButton } from "@/components/run-code-btn"
import { InputOutputPanel } from "@/components/ip-op-panel"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

function RoomSkeleton() {
  return (
    <div className="flex h-screen flex-col bg-background">
      <div className="flex h-14 items-center gap-3 border-b border-border px-4">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-20" />
        <div className="ml-auto flex gap-2">
          <Skeleton className="h-9 w-32 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
        </div>
      </div>
      <div className="flex flex-1">
        <Skeleton className="m-0 h-full flex-1 rounded-none" />
        <Skeleton className="hidden h-full w-72 rounded-none border-l border-border lg:block" />
      </div>
    </div>
  )
}

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const {
    user,
    currentRoom,
    setCurrentRoom,
    addUserToRoom,
    leaveRoom,
    hasHydrated,
    isConnected,
  } = useStore()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [participantsOpen, setParticipantsOpen] = useState(false)

  useEffect(() => {
    const initializeRoom = async () => {
      const roomId = String(params.id || "").toUpperCase()

      if (!hasHydrated) return
      if (!user) {
        router.push("/")
        return
      }

      const existing = useStore.getState().currentRoom
      if (
        existing &&
        existing.id?.toUpperCase() === roomId &&
        existing.users?.some((u) => u.id === user.id)
      ) {
        setIsLoading(false)
        setError(null)
        return
      }

      try {
        setIsLoading(true)
        const { getRoomApi, patchRoomUserApi, createRoomApi } = await import(
          "@/lib/rooms-client"
        )
        const response = await getRoomApi(roomId)

        if (response.ok) {
          const { room } = await response.json()
          const userInRoom = room.users.find((u: { id: string }) => u.id === user.id)

          if (!userInRoom) {
            const addUserResponse = await patchRoomUserApi(
              roomId,
              "add-user",
              user
            )

            if (addUserResponse.ok) {
              const { room: updatedRoom } = await addUserResponse.json()
              setCurrentRoom(updatedRoom)
            } else {
              setCurrentRoom({
                ...room,
                users: [...room.users, user],
              })
            }
          } else {
            setCurrentRoom(room)
          }
        } else if (response.status === 404) {
          const createResponse = await createRoomApi({
            userId: user.id,
            userName: user.name,
            userColor: user.color,
            roomIdOverride: roomId,
          })

          if (createResponse.ok) {
            const { room } = await createResponse.json()
            setCurrentRoom(room)
          } else {
            setError("Failed to create room")
          }
        } else {
          setError("Failed to load room")
        }
      } catch (err) {
        console.error("Room initialization error:", err)

        if (retryCount < 3) {
          setRetryCount((prev) => prev + 1)
          setTimeout(() => {
            initializeRoom()
          }, 1000 * (retryCount + 1))
          return
        }

        setError("Failed to initialize room")
      } finally {
        setIsLoading(false)
      }
    }

    initializeRoom()
  }, [
    user,
    params.id,
    router,
    setCurrentRoom,
    addUserToRoom,
    retryCount,
    hasHydrated,
  ])

  const handleCopyRoomLink = async () => {
    const roomId = String(params.id).toUpperCase()
    try {
      await copyToClipboard(roomId)
      toast.success("Room code copied")
    } catch {
      toast.error("Failed to copy room code")
    }
  }

  const handleRetry = () => {
    setError(null)
    setRetryCount(0)
    setIsLoading(true)
  }

  const handleLeaveRoom = async () => {
    if (!user || !currentRoom) return

    const confirmed = window.confirm("Leave this room?")
    if (!confirmed) return

    try {
      await fetch("/api/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: currentRoom.id,
          action: "remove-user",
          user,
        }),
      })
      toast.success("Left room")
    } catch (err) {
      console.error("Leave room error:", err)
      toast.error("Failed to leave room")
    } finally {
      leaveRoom()
      router.push("/")
    }
  }

  if (isLoading || !hasHydrated) {
    return <RoomSkeleton />
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface">
            <Code className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <h2 className="text-xl font-medium tracking-tight">Something went wrong</h2>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Button onClick={handleRetry}>Retry</Button>
            <Button variant="secondary" onClick={() => router.push("/")}>
              Back home
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!user || !currentRoom) {
    return <RoomSkeleton />
  }

  const roomId = String(params.id).toUpperCase()
  const participantCount = currentRoom.users.length

  const participantsPanel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <span className="text-sm font-medium">Participants</span>
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
            {participantCount}
          </Badge>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <UserList />
      </div>
    </div>
  )

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 md:px-4">
        <Logo className="hidden text-[15px] sm:inline-flex" />
        <Separator orientation="vertical" className="hidden h-5 sm:block" />

        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              isConnected ? "bg-success" : "bg-destructive"
            )}
            title={isConnected ? "Connected" : "Disconnected"}
            aria-label={isConnected ? "Connected" : "Disconnected"}
          />
          <span className="truncate font-mono text-sm text-muted-foreground">
            {roomId}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleCopyRoomLink}
                aria-label="Copy room code"
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy room code</TooltipContent>
          </Tooltip>
        </div>

        <div className="ml-auto flex items-center gap-1.5 md:gap-2">
          <div className="hidden sm:block">
            <LanguageSelector className="w-[130px]" />
          </div>
          <RunCodeButton showShortcut className="hidden sm:inline-flex" />

          <Sheet open={participantsOpen} onOpenChange={setParticipantsOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open participants"
              >
                <PanelRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Participants</SheetTitle>
              </SheetHeader>
              {participantsPanel}
            </SheetContent>
          </Sheet>

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="More options"
                className="sm:hidden"
              >
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-2">
                <LanguageSelector className="w-full" />
              </div>
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault()
                }}
                className="p-0 focus:bg-transparent"
              >
                <div className="w-full px-2 pb-2">
                  <RunCodeButton showShortcut={false} className="w-full" />
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLeaveRoom} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Leave room
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hidden sm:inline-flex"
                onClick={handleLeaveRoom}
                aria-label="Leave room"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Leave room</TooltipContent>
          </Tooltip>
        </div>
      </header>

      <div className="min-h-0 flex-1">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          <ResizablePanel defaultSize={78} minSize={45}>
            <ResizablePanelGroup direction="vertical" className="h-full">
              <ResizablePanel defaultSize={68} minSize={35}>
                <CodeEditor />
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={32} minSize={18}>
                <InputOutputPanel className="h-full border-t border-border bg-surface" />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle withHandle className="hidden lg:flex" />
          <ResizablePanel
            defaultSize={22}
            minSize={16}
            maxSize={32}
            className="hidden lg:block"
          >
            <aside className="h-full border-l border-border bg-surface">
              {participantsPanel}
            </aside>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  )
}
