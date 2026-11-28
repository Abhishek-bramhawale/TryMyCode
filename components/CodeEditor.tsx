"use client"

import { useEffect, useRef, useCallback } from "react"
import Editor from "@monaco-editor/react"
import { useStore } from "@/store/use-store"
import { DEFAULT_CODE_SAMPLES } from "@/lib/constants"
import { emitCodeChange, emitUserTyping, initializeSocket } from "@/lib/socket"
import { useToast } from "@/components/toast"

const EMIT_DEBOUNCE_MS = 80
const TYPING_CLEAR_MS = 180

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
  const updateUserTyping = useStore((s) => s.updateUserTyping)
  const addUserToRoom = useStore((s) => s.addUserToRoom)
  const removeUserFromRoom = useStore((s) => s.removeUserFromRoom)
  const setCurrentRoom = useStore((s) => s.setCurrentRoom)
  const setIsConnected = useStore((s) => s.setIsConnected)
  const { addToast } = useToast()

  const editorRef = useRef<any>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const emitDebounceRef = useRef<NodeJS.Timeout | null>(null)
  const typingClearRef = useRef<NodeJS.Timeout | null>(null)
  const socketRef = useRef<any>(null)
  const isUserTypingRef = useRef(false)
  const isApplyingRemoteRef = useRef(false)
  const previousLanguageRef = useRef<string | null>(null)
  const roomIdRef = useRef<string | null>(null)
  const userRef = useRef(user)
  const currentRoomRef = useRef(currentRoom)
  const addToastRef = useRef(addToast)

  userRef.current = user
  currentRoomRef.current = currentRoom
  addToastRef.current = addToast

  const roomId = currentRoom?.id ?? null
  const userId = user?.id ?? null

  // Socket lifecycle: only reconnect when room or user identity changes
  useEffect(() => {
    if (!roomId || !userId) return

    const activeUser = userRef.current
    if (!activeUser) return

    roomIdRef.current = roomId
    previousLanguageRef.current = currentRoomRef.current?.language ?? null

    const socket = initializeSocket()
    socketRef.current = socket

    const onConnect = () => {
      setIsConnected(true)
      const latestUser = userRef.current
      if (!latestUser) return
      socket.emit("join-room", { roomId, user: latestUser })
    }

    const onDisconnect = () => {
      setIsConnected(false)
    }

    const onCodeUpdate = ({ code }: { code: string }) => {
      if (!editorRef.current || isUserTypingRef.current || isApplyingRemoteRef.current) {
        return
      }

      const model = editorRef.current.getModel()
      if (!model || model.getValue() === code) return

      const position = editorRef.current.getPosition()
      const selection = editorRef.current.getSelection()

      isApplyingRemoteRef.current = true
      model.setValue(code)
      updateRoomCode(code)
      restoreCursor(editorRef.current, position, selection)
      // Allow Monaco onChange from setValue to settle before clearing flag
      queueMicrotask(() => {
        isApplyingRemoteRef.current = false
      })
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
      queueMicrotask(() => {
        isApplyingRemoteRef.current = false
      })
      emitCodeChange(roomId, sampleCode)
    }

    const onUserJoined = ({ user: newUser }: { user: any }) => {
      addUserToRoom(newUser)
      const latestUser = userRef.current
      if (newUser.id !== latestUser?.id) {
        addToastRef.current(`${newUser.name} joined the room!`, "success")
      }
    }

    const onUserLeft = ({ userId: leftUserId }: { userId: string }) => {
      const leavingUser = currentRoomRef.current?.users.find(
        (u) => u.id === leftUserId
      )
      removeUserFromRoom(leftUserId)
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
    }

    const onRoomState = (roomState: any) => {
      // Only apply room-state code when local user is not actively typing
      if (roomState.code && editorRef.current && !isUserTypingRef.current) {
        const model = editorRef.current.getModel()
        if (model && model.getValue() !== roomState.code) {
          const position = editorRef.current.getPosition()
          const selection = editorRef.current.getSelection()
          isApplyingRemoteRef.current = true
          model.setValue(roomState.code)
          restoreCursor(editorRef.current, position, selection)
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
      // Merge into existing room so we don't clobber local-only fields unexpectedly
      setCurrentRoom({
        ...(currentRoomRef.current || {}),
        ...roomState,
        id: roomState.id || roomId,
      })
    }

    socket.on("connect", onConnect)
    socket.on("disconnect", onDisconnect)
    socket.on("code-update", onCodeUpdate)
    socket.on("language-update", onLanguageUpdate)
    socket.on("user-joined", onUserJoined)
    socket.on("user-left", onUserLeft)
    socket.on("user-typing", onUserTyping)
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
      socket.off("room-state", onRoomState)
      // Do not disconnect shared socket here if navigating within app;
      // only disconnect when leaving room (handled below) or room changes.
      isUserTypingRef.current = false
      if (emitDebounceRef.current) clearTimeout(emitDebounceRef.current)
      if (typingClearRef.current) clearTimeout(typingClearRef.current)
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    }
  }, [
    roomId,
    userId,
    setIsConnected,
    updateRoomCode,
    updateRoomLanguage,
    updateUserTyping,
    addUserToRoom,
    removeUserFromRoom,
    setCurrentRoom,
  ])

  // Disconnect when leaving the room entirely
  useEffect(() => {
    if (!roomId && socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
      setIsConnected(false)
    }
  }, [roomId, setIsConnected])

  // Language change from local UI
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
    queueMicrotask(() => {
      isApplyingRemoteRef.current = false
    })
  }, [language, roomId, updateRoomCode])

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor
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
  }

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (value === undefined || !roomIdRef.current) return
      if (isApplyingRemoteRef.current) return

      isUserTypingRef.current = true
      updateRoomCode(value)

      if (emitDebounceRef.current) {
        clearTimeout(emitDebounceRef.current)
      }

      const activeRoomId = roomIdRef.current
      emitDebounceRef.current = setTimeout(() => {
        emitCodeChange(activeRoomId, value)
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
    [updateRoomCode]
  )

  if (!currentRoom) return null

  return (
    <div className="h-full">
      <Editor
        height="100%"
        defaultLanguage="javascript"
        language={currentRoom.language}
        theme="vs-dark"
        // Uncontrolled: avoid React value resets that jump cursor to top
        defaultValue={currentRoom.code}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: "on",
          roundedSelection: false,
          scrollBeyondLastLine: false,
          readOnly: false,
          automaticLayout: true,
          wordWrap: "on",
          suggestOnTriggerCharacters: true,
          acceptSuggestionOnEnter: "on",
          tabCompletion: "on",
          wordBasedSuggestions: "allDocuments",
          renderWhitespace: "none",
          renderControlCharacters: false,
          renderLineHighlight: "none",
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
