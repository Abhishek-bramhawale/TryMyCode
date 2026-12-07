'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useStore } from '@/store/use-store'
import { generateRoomId, generateUserId } from '@/lib/utils'
import { DEFAULT_CODE_SAMPLES, USER_COLORS } from '@/lib/constants'
import { Code, Users, ArrowRight } from 'lucide-react'
import { useToast } from '@/components/toast'
import { Header } from '@/components/header'
import { createRoomApi, warmupRealtimeServer } from '@/lib/rooms-client'

export default function Home() {
  const [username, setUsername] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const router = useRouter()
  const { user, setUser, setCurrentRoom } = useStore()
  const { addToast } = useToast()

  useEffect(() => {
    if (user) setUsername(user.name)
  }, [user])

  useEffect(() => {
    warmupRealtimeServer()
  }, [])

  const handleCreateRoom = async () => {
    if (!username.trim()) {
      addToast('Please enter your name', 'error')
      return
    }

    setIsCreating(true)

    const color =
      user?.color || USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
    const activeUser = user
      ? user.name === username.trim()
        ? user
        : { ...user, name: username.trim() }
      : {
          id: generateUserId(),
          name: username.trim(),
          color,
        }

    setUser(activeUser)

    const roomId = generateRoomId()
    const room = {
      id: roomId,
      users: [activeUser],
      code: DEFAULT_CODE_SAMPLES.javascript,
      language: 'javascript',
      input: '',
      output: '',
      isRunning: false,
      createdAt: new Date().toISOString(),
    }

    setCurrentRoom(room)
    router.push(`/room/${roomId}`)

    createRoomApi({
      userId: activeUser.id,
      userName: activeUser.name,
      userColor: activeUser.color,
      roomIdOverride: roomId,
    }).catch((err) => {
      console.error('Background create room error:', err)
    })
  }

  const handleJoinRoom = () => {
    if (!username.trim()) {
      addToast('Please enter your name first', 'error')
      return
    }

    const color =
      user?.color || USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
    if (!user) {
      setUser({
        id: generateUserId(),
        name: username.trim(),
        color,
      })
    } else if (user.name !== username.trim()) {
      setUser({ ...user, name: username.trim() })
    }

    router.push('/join')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <Header />
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto text-center">
          <div className="mb-8">
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-primary/10 rounded-full">
                <Code className="h-12 w-12 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl font-bold mb-4">
              Welcome to <span className="text-primary">TryMyCode</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Realtime collaborative code editing with live compilation and
              interpretation
            </p>
          </div>

          <div className="bg-card border rounded-lg p-8 mb-8">
            <h2 className="text-2xl font-semibold mb-6">Get Started</h2>

            <div className="space-y-4 mb-6">
              <Input
                placeholder="Enter your name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="text-center text-lg"
                disabled={isCreating}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isCreating) {
                    handleCreateRoom()
                  }
                }}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={handleCreateRoom}
                disabled={isCreating || !username.trim()}
                className="flex-1 h-12 text-lg group hover:bg-gradient-to-r hover:from-primary hover:to-primary/80 disabled:opacity-50"
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                    Opening room...
                  </>
                ) : (
                  <>
                    <Code className="mr-2 h-5 w-5" />
                    Create New Room
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform duration-200" />
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                className="flex-1 h-12 text-lg group hover:bg-gradient-to-r hover:from-accent hover:to-accent/80"
                onClick={handleJoinRoom}
              >
                <Users className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                Join Existing Room
              </Button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-card border border-gray-200 rounded-lg p-6 hover:shadow-[0_0_0_3px_rgba(59,130,246,0.5)] transition-shadow duration-300">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-blue-500/10 rounded-full">
                  <Code className="h-6 w-6 text-blue-500" />
                </div>
              </div>
              <h3 className="font-semibold mb-2">Real time Editing</h3>
              <p className="text-sm text-muted-foreground">
                Collaborate with others in realtime with live code synchronization
              </p>
            </div>

            <div className="bg-card border border-gray-200 rounded-lg p-6 hover:shadow-[0_0_0_3px_rgba(16,185,129,0.5)] transition-shadow duration-300">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-green-500/10 rounded-full">
                  <Code className="h-6 w-6 text-green-500" />
                </div>
              </div>
              <h3 className="font-semibold mb-2">Live Compilation</h3>
              <p className="text-sm text-muted-foreground">
                Run your code instantly with support for multiple programming
                languages
              </p>
            </div>

            <div className="bg-card border border-gray-200 rounded-lg p-6 hover:shadow-[0_0_0_3px_rgba(168,85,247,0.5)] transition-shadow duration-300">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-purple-500/10 rounded-full">
                  <Users className="h-6 w-6 text-purple-500" />
                </div>
              </div>
              <h3 className="font-semibold mb-2">User Presence</h3>
              <p className="text-sm text-muted-foreground">
                See who&apos;s online and what they&apos;re working on in realtime
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
