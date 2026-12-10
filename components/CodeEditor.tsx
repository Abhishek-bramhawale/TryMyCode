"use client"

import { useEffect, useRef, useCallback } from "react"
import Editor, { type Monaco } from "@monaco-editor/react"
import { useTheme } from "next-themes"
import type { Socket } from "socket.io-client"
import { useStore } from "@/store/use-store"
import { DEFAULT_CODE_SAMPLES } from "@/lib/constants"
import {
  emitCodeChange,
  emitCursorChange,
  emitUserTyping,
  initializeSocket,
} from "@/lib/socket"
import { RemoteCursorManager } from "@/lib/remote-cursors"
import { useToast } from "@/components/toast"

const MONACO_DARK = "trymycode-dark"
const MONACO_LIGHT = "trymycode-light"

function registerMonacoThemes(monaco: Monaco) {
  monaco.editor.defineTheme(MONACO_DARK, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "52525b", fontStyle: "italic" },
      { token: "string", foreground: "a1a1aa" },
      { token: "keyword", foreground: "e4e4e7" },
      { token: "number", foreground: "a1a1aa" },
      { token: "type", foreground: "d4d4d8" },
    ],
    colors: {
      "editor.background": "#000000",
      "editor.foreground": "#e4e4e7",
      "editor.lineHighlightBackground": "#0a0a0a",
      "editor.selectionBackground": "#27272a",
      "editor.inactiveSelectionBackground": "#18181b",
      "editorCursor.foreground": "#ffffff",
      "editorWhitespace.foreground": "#27272a",
      "editorLineNumber.foreground": "#3f3f46",
      "editorLineNumber.activeForeground": "#a1a1aa",
      "editorIndentGuide.background": "#18181b",
      "editorIndentGuide.activeBackground": "#27272a",
      "editorWidget.background": "#0a0a0a",
      "editorWidget.border": "#27272a",
      "editorSuggestWidget.background": "#0a0a0a",
      "editorSuggestWidget.border": "#27272a",
      "scrollbarSlider.background": "#27272a66",
      "scrollbarSlider.hoverBackground": "#3f3f4688",
      "scrollbarSlider.activeBackground": "#52525baa",
    },
  })

  monaco.editor.defineTheme(MONACO_LIGHT, {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "71717a", fontStyle: "italic" },
      { token: "string", foreground: "52525b" },
      { token: "keyword", foreground: "18181b" },
      { token: "number", foreground: "52525b" },
      { token: "type", foreground: "3f3f46" },
    ],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#18181b",
      "editor.lineHighlightBackground": "#fafafa",
      "editor.selectionBackground": "#e4e4e7",
      "editor.inactiveSelectionBackground": "#f4f4f5",
      "editorCursor.foreground": "#09090b",
      "editorWhitespace.foreground": "#e4e4e7",
      "editorLineNumber.foreground": "#a1a1aa",
      "editorLineNumber.activeForeground": "#52525b",
      "editorIndentGuide.background": "#f4f4f5",
      "editorIndentGuide.activeBackground": "#e4e4e7",
      "editorWidget.background": "#ffffff",
      "editorWidget.border": "#e4e4e7",
      "editorSuggestWidget.background": "#ffffff",
      "editorSuggestWidget.border": "#e4e4e7",
      "scrollbarSlider.background": "#a1a1aa44",
      "scrollbarSlider.hoverBackground": "#71717a66",
      "scrollbarSlider.activeBackground": "#52525b88",
    },
  })
}

const EMIT_DEBOUNCE_MS = 80
const TYPING_CLEAR_MS = 180
const CURSOR_THROTTLE_MS = 40

/* Monaco editor instance typings are loose across @monaco-editor/react versions */
/* eslint-disable @typescript-eslint/no-explicit-any */
function restoreCursor(editor: any, position: any, selection: any) {
  const model = editor.getModel()
  if (!model) return

  const lineCount = model.getLineCount()
  if (position) {
    const lineNumber = Math.min(Math.max(1, position.lineNumber), lineCount)
    const maxColumn = model.getLineMaxColumn(lineNumber)
    const column = Math.min(Math.max(1, position.column), maxColumn)
    editor.setPosition({ lineNumber, column })
  }

  if (selection) {
    const startLine = Math.min(Math.max(1, selection.startLineNumber), lineCount)
    const endLine = Math.min(Math.max(1, selection.endLineNumber), lineCount)
    editor.setSelection({
      startLineNumber: startLine,
      startColumn: Math.min(
        Math.max(1, selection.startColumn),
        model.getLineMaxColumn(startLine)
      ),
      endLineNumber: endLine,
      endColumn: Math.min(
        Math.max(1, selection.endColumn),
        model.getLineMaxColumn(endLine)
      ),
    })
  }
}

export function CodeEditor() {
  const currentRoom = useStore((s) => s.currentRoom)
  const user = useStore((s) => s.user)
  const updateRoomCode = useStore((s) => s.updateRoomCode)
  const updateRoomLanguage = useStore((s) => s.updateRoomLanguage)
  const updateRoomInput = useStore((s) => s.updateRoomInput)
  const updateRoomOutput = useStore((s) => s.updateRoomOutput)
  const setRoomRunning = useStore((s) => s.setRoomRunning)
  const updateUserTyping = useStore((s) => s.updateUserTyping)
  const addUserToRoom = useStore((s) => s.addUserToRoom)
  const removeUserFromRoom = useStore((s) => s.removeUserFromRoom)
  const setCurrentRoom = useStore((s) => s.setCurrentRoom)
  const setIsConnected = useStore((s) => s.setIsConnected)
  const { addToast } = useToast()
  const { resolvedTheme } = useTheme()
  const monacoTheme =
    resolvedTheme === "light" ? MONACO_LIGHT : MONACO_DARK

  const editorRef = useRef<any>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const emitDebounceRef = useRef<NodeJS.Timeout | null>(null)
  const typingClearRef = useRef<NodeJS.Timeout | null>(null)
  const cursorThrottleRef = useRef<NodeJS.Timeout | null>(null)
  const socketRef = useRef<Socket | null>(null)
  const isUserTypingRef = useRef(false)
  const isApplyingRemoteRef = useRef(false)
  const previousLanguageRef = useRef<string | null>(null)
  const roomIdRef = useRef<string | null>(null)
  const userRef = useRef(user)
  const currentRoomRef = useRef(currentRoom)
  const addToastRef = useRef(addToast)
  const remoteCursorsRef = useRef(new RemoteCursorManager())

  userRef.current = user
  currentRoomRef.current = currentRoom
  addToastRef.current = addToast

  const roomId = currentRoom?.id ?? null
  const userId = user?.id ?? null

  const getCursorPayload = useCallback(() => {
    const latestUser = userRef.current
    const pos = editorRef.current?.getPosition?.()
    if (!latestUser || !pos) return null
    return {
      userId: latestUser.id,
      name: latestUser.name,
      color: latestUser.color,
      lineNumber: pos.lineNumber,
      column: pos.column,
    }
  }, [])

  /** Cursor-only broadcast (mouse/arrows). Skipped while typing — code-change carries cursor. */
  const broadcastCursor = useCallback(
    (lineNumber: number, column: number) => {
      if (isUserTypingRef.current || isApplyingRemoteRef.current) return

      const activeRoomId = roomIdRef.current
      const latestUser = userRef.current
      if (!activeRoomId || !latestUser) return

      if (cursorThrottleRef.current) {
        clearTimeout(cursorThrottleRef.current)
      }

      cursorThrottleRef.current = setTimeout(() => {
        emitCursorChange(activeRoomId, {
          userId: latestUser.id,
          name: latestUser.name,
          color: latestUser.color,
          lineNumber,
          column,
        })
      }, CURSOR_THROTTLE_MS)
    },
    []
  )

  // Socket lifecycle: only reconnect when room or user identity changes
  useEffect(() => {
    if (!roomId || !userId) return

    const activeUser = userRef.current
    if (!activeUser) return

    roomIdRef.current = roomId
    previousLanguageRef.current = currentRoomRef.current?.language ?? null

    const socket = initializeSocket()
    socketRef.current = socket
    const remoteCursors = remoteCursorsRef.current
    remoteCursors.setLocalUserId(userId)
    remoteCursors.clear()

    const onConnect = () => {
      setIsConnected(true)
      const latestUser = userRef.current
      if (!latestUser) return
      remoteCursors.setLocalUserId(latestUser.id)
      socket.emit("join-room", { roomId, user: latestUser })

      // Share current caret so late joiners see it (after join settles)
      setTimeout(() => {
        const cursor = getCursorPayload()
        if (cursor && roomIdRef.current === roomId) {
          emitCursorChange(roomId, cursor)
        }
      }, 50)
    }

    const onDisconnect = () => {
      setIsConnected(false)
    }

    const onCodeUpdate = ({
      code,
      cursor,
    }: {
      code: string
      cursor?: {
        userId: string
        name: string
        color: string
        lineNumber: number
        column: number
      }
    }) => {
      if (!editorRef.current || isUserTypingRef.current || isApplyingRemoteRef.current) {
        // Still update remote cursor if we skipped code apply while typing
        if (cursor && cursor.userId !== userRef.current?.id) {
          remoteCursors.upsert(cursor)
        }
        return
      }

      const model = editorRef.current.getModel()
      if (!model) return

      const position = editorRef.current.getPosition()
      const selection = editorRef.current.getSelection()

      if (model.getValue() !== code) {
        isApplyingRemoteRef.current = true
        model.setValue(code)
        updateRoomCode(code)
        restoreCursor(editorRef.current, position, selection)
        queueMicrotask(() => {
          isApplyingRemoteRef.current = false
          // Apply cursor AFTER document matches sender, then reclamp all
          if (cursor && cursor.userId !== userRef.current?.id) {
            remoteCursors.upsert(cursor)
          }
          remoteCursors.relayoutAll()
        })
      } else if (cursor && cursor.userId !== userRef.current?.id) {
        remoteCursors.upsert(cursor)
        remoteCursors.relayoutAll()
      }
    }

    const onLanguageUpdate = ({ language }: { language: string }) => {
      updateRoomLanguage(language)
      const sampleCode =
        DEFAULT_CODE_SAMPLES[language as keyof typeof DEFAULT_CODE_SAMPLES]
      if (!sampleCode || !editorRef.current) return

      const model = editorRef.current.getModel()
      if (!model) return

      isApplyingRemoteRef.current = true
      model.setValue(sampleCode)
      updateRoomCode(sampleCode)
      previousLanguageRef.current = language
      remoteCursors.relayoutAll()
      queueMicrotask(() => {
        isApplyingRemoteRef.current = false
      })
      emitCodeChange(roomId, sampleCode)
    }

    const onUserJoined = ({
      user: newUser,
    }: {
      user: { id: string; name: string; color: string }
    }) => {
      addUserToRoom(newUser)
      const latestUser = userRef.current
      if (newUser.id !== latestUser?.id) {
        addToastRef.current(`${newUser.name} joined the room!`, "success")
        const cursor = getCursorPayload()
        if (cursor) {
          emitCursorChange(roomId, cursor)
        }
      }
    }

    const onUserLeft = ({ userId: leftUserId }: { userId: string }) => {
      const leavingUser = currentRoomRef.current?.users.find(
        (u) => u.id === leftUserId
      )
      removeUserFromRoom(leftUserId)
      remoteCursors.remove(leftUserId)
      const latestUser = userRef.current
      if (leavingUser && leavingUser.id !== latestUser?.id) {
        addToastRef.current(`${leavingUser.name} left the room`, "info")
      }
    }

    const onUserTyping = ({
      userId: typingUserId,
      isTyping,
    }: {
      userId: string
      isTyping: boolean
    }) => {
      updateUserTyping(typingUserId, isTyping)
      // Remote user stopped typing — drop their caret so it doesn't linger
      if (!isTyping && typingUserId !== userRef.current?.id) {
        remoteCursors.remove(typingUserId)
      }
    }

    const onCursorUpdate = (payload: {
      userId: string
      name: string
      color: string
      lineNumber: number
      column: number
    }) => {
      const latestUser = userRef.current
      if (!payload?.userId || payload.userId === latestUser?.id) return
      // Only the latest active remote editor's caret is shown
      remoteCursors.upsert(payload)
    }

    const onInputUpdate = ({ input }: { input: string }) => {
      updateRoomInput(input ?? "")
    }

    const onExecutionUpdate = (payload: {
      status: "running" | "done"
      userId?: string
      userName?: string
      output?: string
      error?: string | null
      isRunning?: boolean
    }) => {
      const latestUser = userRef.current
      if (payload.userId && payload.userId === latestUser?.id) return

      if (payload.status === "running" || payload.isRunning) {
        setRoomRunning(true)
        updateRoomOutput("")
        if (payload.userName) {
          addToastRef.current(`${payload.userName} is running code...`, "info")
        }
        return
      }

      setRoomRunning(false)
      if (typeof payload.output === "string") {
        updateRoomOutput(payload.output)
      }
      if (payload.error) {
        addToastRef.current(
          `${payload.userName || "Someone"}'s run finished with an error`,
          "error"
        )
      } else if (payload.userName) {
        addToastRef.current(`${payload.userName} ran the code`, "success")
      }
    }

    const onRoomState = (roomState: {
      id?: string
      code?: string
      language?: string
      input?: string
      output?: string
      isRunning?: boolean
      users?: { id: string; name: string; color: string }[]
    }) => {
      if (roomState.code && editorRef.current && !isUserTypingRef.current) {
        const model = editorRef.current.getModel()
        if (model && model.getValue() !== roomState.code) {
          const position = editorRef.current.getPosition()
          const selection = editorRef.current.getSelection()
          isApplyingRemoteRef.current = true
          model.setValue(roomState.code)
          restoreCursor(editorRef.current, position, selection)
          remoteCursors.relayoutAll()
          queueMicrotask(() => {
            isApplyingRemoteRef.current = false
          })
        }
        updateRoomCode(roomState.code)
      }
      if (roomState.language) {
        updateRoomLanguage(roomState.language)
        previousLanguageRef.current = roomState.language
      }
      if (typeof roomState.input === "string") {
        updateRoomInput(roomState.input)
      }
      if (typeof roomState.output === "string") {
        updateRoomOutput(roomState.output)
      }
      if (typeof roomState.isRunning === "boolean") {
        setRoomRunning(roomState.isRunning)
      }
      const prev = currentRoomRef.current
      setCurrentRoom({
        id: roomState.id || roomId,
        users: roomState.users ?? prev?.users ?? [],
        code: roomState.code ?? prev?.code ?? "",
        language: roomState.language ?? prev?.language ?? "javascript",
        input: roomState.input ?? prev?.input ?? "",
        output: roomState.output ?? prev?.output ?? "",
        isRunning: roomState.isRunning ?? prev?.isRunning ?? false,
        name: prev?.name,
        createdAt: prev?.createdAt,
      })
    }

    socket.on("connect", onConnect)
    socket.on("disconnect", onDisconnect)
    socket.on("code-update", onCodeUpdate)
    socket.on("language-update", onLanguageUpdate)
    socket.on("user-joined", onUserJoined)
    socket.on("user-left", onUserLeft)
    socket.on("user-typing", onUserTyping)
    socket.on("cursor-update", onCursorUpdate)
    socket.on("input-update", onInputUpdate)
    socket.on("execution-update", onExecutionUpdate)
    socket.on("room-state", onRoomState)

    if (socket.connected) {
      onConnect()
    } else {
      socket.connect()
    }

    return () => {
      socket.off("connect", onConnect)
      socket.off("disconnect", onDisconnect)
      socket.off("code-update", onCodeUpdate)
      socket.off("language-update", onLanguageUpdate)
      socket.off("user-joined", onUserJoined)
      socket.off("user-left", onUserLeft)
      socket.off("user-typing", onUserTyping)
      socket.off("cursor-update", onCursorUpdate)
      socket.off("input-update", onInputUpdate)
      socket.off("execution-update", onExecutionUpdate)
      socket.off("room-state", onRoomState)
      remoteCursors.clear()
      isUserTypingRef.current = false
      if (emitDebounceRef.current) clearTimeout(emitDebounceRef.current)
      if (typingClearRef.current) clearTimeout(typingClearRef.current)
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      if (cursorThrottleRef.current) clearTimeout(cursorThrottleRef.current)
    }
  }, [
    roomId,
    userId,
    setIsConnected,
    updateRoomCode,
    updateRoomLanguage,
    updateRoomInput,
    updateRoomOutput,
    setRoomRunning,
    updateUserTyping,
    addUserToRoom,
    removeUserFromRoom,
    setCurrentRoom,
    getCursorPayload,
  ])

  useEffect(() => {
    if (!roomId && socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
      remoteCursorsRef.current.clear()
      setIsConnected(false)
    }
  }, [roomId, setIsConnected])

  const language = currentRoom?.language
  useEffect(() => {
    if (!roomId || !language || !editorRef.current) return
    if (language === previousLanguageRef.current) return

    const sampleCode =
      DEFAULT_CODE_SAMPLES[language as keyof typeof DEFAULT_CODE_SAMPLES]
    if (!sampleCode) return

    const model = editorRef.current.getModel()
    if (!model) return

    const position = editorRef.current.getPosition()
    isApplyingRemoteRef.current = true
    model.setValue(sampleCode)
    updateRoomCode(sampleCode)
    emitCodeChange(roomId, sampleCode)
    if (position) {
      restoreCursor(editorRef.current, position, null)
    }
    previousLanguageRef.current = language
    remoteCursorsRef.current.relayoutAll()
    queueMicrotask(() => {
      isApplyingRemoteRef.current = false
    })
  }, [language, roomId, updateRoomCode])

  const handleBeforeMount = (monaco: Monaco) => {
    registerMonacoThemes(monaco)
  }

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor
    registerMonacoThemes(monaco)
    monaco.editor.setTheme(
      resolvedTheme === "light" ? MONACO_LIGHT : MONACO_DARK
    )
    remoteCursorsRef.current.attach(editor)
    if (userRef.current?.id) {
      remoteCursorsRef.current.setLocalUserId(userRef.current.id)
    }

    const room = currentRoomRef.current
    if (room) {
      const sampleCode =
        DEFAULT_CODE_SAMPLES[room.language as keyof typeof DEFAULT_CODE_SAMPLES]
      isApplyingRemoteRef.current = true
      editor.setValue(room.code || sampleCode || "")
      previousLanguageRef.current = room.language
      queueMicrotask(() => {
        isApplyingRemoteRef.current = false
      })
    }

    editor.onDidChangeCursorPosition((e: { position: { lineNumber: number; column: number } }) => {
      if (isApplyingRemoteRef.current) return
      // While typing, cursor rides with code-change to avoid off-by-one
      if (isUserTypingRef.current) return
      // Local navigation becomes the "latest" activity — drop stale remote caret
      remoteCursorsRef.current.hideForLocalEdit()
      broadcastCursor(e.position.lineNumber, e.position.column)
    })
  }

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (value === undefined || !roomIdRef.current) return
      if (isApplyingRemoteRef.current) return

      isUserTypingRef.current = true
      // You're the latest editor — hide stale remote caret on this side
      remoteCursorsRef.current.hideForLocalEdit()
      updateRoomCode(value)

      if (emitDebounceRef.current) {
        clearTimeout(emitDebounceRef.current)
      }

      const activeRoomId = roomIdRef.current
      emitDebounceRef.current = setTimeout(() => {
        // Read cursor AFTER the keystroke so space/enter land on the right column
        const cursor = getCursorPayload() || undefined
        emitCodeChange(activeRoomId, value, cursor || undefined)
        if (typingClearRef.current) {
          clearTimeout(typingClearRef.current)
        }
        typingClearRef.current = setTimeout(() => {
          isUserTypingRef.current = false
        }, TYPING_CLEAR_MS)
      }, EMIT_DEBOUNCE_MS)

      const latestUser = userRef.current
      if (latestUser) {
        emitUserTyping(activeRoomId, latestUser.id, true)
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current)
        }
        typingTimeoutRef.current = setTimeout(() => {
          emitUserTyping(activeRoomId, latestUser.id, false)
        }, 1500)
      }
    },
    [updateRoomCode, getCursorPayload]
  )

  useEffect(() => {
    if (!editorRef.current) return
    // Theme name is applied via Editor `theme` prop; force layout refresh
    try {
      editorRef.current.updateOptions?.({})
    } catch {
      /* ignore */
    }
  }, [monacoTheme])

  if (!currentRoom) return null

  return (
    <div className="h-full bg-background">
      <Editor
        height="100%"
        defaultLanguage="javascript"
        language={currentRoom.language}
        theme={monacoTheme}
        defaultValue={currentRoom.code}
        beforeMount={handleBeforeMount}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          lineNumbers: "on",
          roundedSelection: false,
          scrollBeyondLastLine: false,
          readOnly: false,
          automaticLayout: true,
          wordWrap: "on",
          padding: { top: 16, bottom: 16 },
          suggestOnTriggerCharacters: true,
          acceptSuggestionOnEnter: "on",
          tabCompletion: "on",
          wordBasedSuggestions: "allDocuments",
          renderWhitespace: "none",
          renderControlCharacters: false,
          renderLineHighlight: "line",
          cursorBlinking: "smooth",
          cursorSmoothCaretAnimation: "on",
          smoothScrolling: true,
          folding: false,
          bracketPairColorization: { enabled: false },
          guides: { bracketPairs: false },
          quickSuggestions: false,
          parameterHints: { enabled: false },
          hover: { enabled: false },
        }}
      />
    </div>
  )
}
