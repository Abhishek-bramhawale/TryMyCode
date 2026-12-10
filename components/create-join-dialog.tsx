"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { useStore } from "@/store/use-store"
import { generateRoomId, generateUserId } from "@/lib/utils"
import { DEFAULT_CODE_SAMPLES, USER_COLORS } from "@/lib/constants"
import { createRoomApi, getRoomApi, warmupRealtimeServer } from "@/lib/rooms-client"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultTab?: "create" | "join"
}

export function CreateJoinDialog({
  open,
  onOpenChange,
  defaultTab = "create",
}: Props) {
  const router = useRouter()
  const { user, setUser, setCurrentRoom } = useStore()
  const [tab, setTab] = useState(defaultTab)
  const [name, setName] = useState(user?.name || "")
  const [roomCode, setRoomCode] = useState("")
  const [nameError, setNameError] = useState("")
  const [codeError, setCodeError] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setTab(defaultTab)
      setName(user?.name || "")
      setRoomCode("")
      setNameError("")
      setCodeError("")
      warmupRealtimeServer()
    }
  }, [open, defaultTab, user?.name])

  const ensureUser = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError("Please enter your name")
      return null
    }
    setNameError("")
    const color =
      user?.color || USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
    const activeUser = user
      ? { ...user, name: trimmed }
      : { id: generateUserId(), name: trimmed, color }
    setUser(activeUser)
    return activeUser
  }

  const handleCreate = async () => {
    const activeUser = ensureUser()
    if (!activeUser) return

    setBusy(true)
    const roomId = generateRoomId()
    const room = {
      id: roomId,
      users: [activeUser],
      code: DEFAULT_CODE_SAMPLES.javascript,
      language: "javascript",
      input: "",
      output: "",
      isRunning: false,
      createdAt: new Date().toISOString(),
    }
    setCurrentRoom(room)
    onOpenChange(false)
    router.push(`/room/${roomId}`)
    createRoomApi({
      userId: activeUser.id,
      userName: activeUser.name,
      userColor: activeUser.color,
      roomIdOverride: roomId,
    }).catch(() => {})
    setBusy(false)
  }

  const handleJoin = async () => {
    const activeUser = ensureUser()
    if (!activeUser) return

    const code = roomCode.trim().toUpperCase()
    if (code.length < 4) {
      setCodeError("Enter a valid room code")
      return
    }
    setCodeError("")
    setBusy(true)

    try {
      const response = await getRoomApi(code)
      if (!response.ok) {
        if (response.status === 404) {
          setCodeError("Room not found. Check the code and try again.")
        } else {
          toast.error("Could not join room. Try again.")
        }
        return
      }
      const { room } = await response.json()
      setCurrentRoom(room)
      onOpenChange(false)
      router.push(`/room/${code}`)
    } catch {
      toast.error("Could not join room. Check your connection.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Get started</DialogTitle>
          <DialogDescription>
            Create a new room or join with a 6-character code.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "create" | "join")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create">Create</TabsTrigger>
            <TabsTrigger value="join">Join</TabsTrigger>
          </TabsList>

          <TabsContent value="create" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="create-name">Your name</Label>
              <Input
                id="create-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              {nameError && tab === "create" && (
                <p className="text-sm text-destructive">{nameError}</p>
              )}
            </div>
            <Button
              className="w-full"
              size="lg"
              onClick={handleCreate}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>
                  Create room
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="join" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="join-name">Your name</Label>
              <Input
                id="join-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
              />
              {nameError && tab === "join" && (
                <p className="text-sm text-destructive">{nameError}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Room code</Label>
              <InputOTP
                maxLength={6}
                value={roomCode}
                onChange={(v) => setRoomCode(v.toUpperCase())}
                inputMode="text"
              >
                <InputOTPGroup>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {codeError && (
                <p className="text-sm text-destructive">{codeError}</p>
              )}
            </div>
            <Button
              className="w-full"
              size="lg"
              onClick={handleJoin}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>
                  Join room
                  <ArrowRight />
                </>
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
