const { createServer } = require('http')
const { Server } = require('socket.io')
const { URL } = require('url')

const DEFAULT_CODE = {
  javascript: `console.log("Hello, World!");

function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log("Fibonacci of 10:", fibonacci(10));`,
  python: `print("Hello, World!")

def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

print("Fibonacci of 10:", fibonacci(10))`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}`,
  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`
}

const rooms = new Map()
const userSockets = new Map()

function normalizeRoomId(roomId) {
  return String(roomId || '').trim().toUpperCase()
}

function createRoomRecord({ roomId, user }) {
  const id = normalizeRoomId(roomId)
  return {
    id,
    users: user ? [user] : [],
    code: DEFAULT_CODE.javascript,
    language: 'javascript',
    input: '',
    output: '',
    isRunning: false,
    createdAt: new Date().toISOString()
  }
}

function getRoom(roomId) {
  return rooms.get(normalizeRoomId(roomId)) || null
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.NEXT_PUBLIC_CLIENT_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1e6) {
        reject(new Error('Request body too large'))
        req.destroy()
      }
    })
    req.on('end', () => {
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch (error) {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

async function handleHttp(req, res) {
  const origin = process.env.NEXT_PUBLIC_CLIENT_ORIGIN || '*'
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    })
    res.end()
    return
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const pathname = url.pathname.replace(/\/+$/, '') || '/'

  try {
    if (req.method === 'GET' && (pathname === '/' || pathname === '/health')) {
      sendJson(res, 200, { ok: true, service: 'trymycode-ws' })
      return
    }

    // POST /rooms — create room
    if (req.method === 'POST' && pathname === '/rooms') {
      const body = await readBody(req)
      const { userId, userName, userColor, roomIdOverride } = body

      if (!userId || !userName) {
        sendJson(res, 400, { error: 'User ID and name are required' })
        return
      }

      const roomId = normalizeRoomId(
        roomIdOverride || Math.random().toString(36).substring(2, 8)
      )

      const existing = getRoom(roomId)
      if (existing && roomIdOverride) {
        const user = { id: userId, name: userName, color: userColor }
        if (!existing.users.find((u) => u.id === user.id)) {
          existing.users.push(user)
        }
        rooms.set(roomId, existing)
        sendJson(res, 200, { room: existing })
        return
      }

      if (existing && !roomIdOverride) {
        // Extremely unlikely collision for random IDs — generate another
        const retryId = normalizeRoomId(Math.random().toString(36).substring(2, 8))
        const room = createRoomRecord({
          roomId: retryId,
          user: { id: userId, name: userName, color: userColor }
        })
        rooms.set(room.id, room)
        sendJson(res, 200, { room })
        return
      }

      const room = createRoomRecord({
        roomId,
        user: { id: userId, name: userName, color: userColor }
      })
      rooms.set(room.id, room)
      sendJson(res, 200, { room })
      return
    }

    // GET /rooms/:id
    if (req.method === 'GET' && pathname.startsWith('/rooms/')) {
      const roomId = normalizeRoomId(pathname.slice('/rooms/'.length))
      const room = getRoom(roomId)
      if (!room) {
        sendJson(res, 404, { error: 'Room not found' })
        return
      }
      sendJson(res, 200, { room })
      return
    }

    // PUT /rooms/:id — update room fields
    if (req.method === 'PUT' && pathname.startsWith('/rooms/')) {
      const roomId = normalizeRoomId(pathname.slice('/rooms/'.length))
      const room = getRoom(roomId)
      if (!room) {
        sendJson(res, 404, { error: 'Room not found' })
        return
      }
      const body = await readBody(req)
      const { roomId: _ignored, ...updates } = body
      Object.assign(room, updates, { id: roomId })
      rooms.set(roomId, room)
      sendJson(res, 200, { room })
      return
    }

    // PATCH /rooms/:id — add/remove user
    if (req.method === 'PATCH' && pathname.startsWith('/rooms/')) {
      const roomId = normalizeRoomId(pathname.slice('/rooms/'.length))
      const room = getRoom(roomId)
      if (!room) {
        sendJson(res, 404, { error: 'Room not found' })
        return
      }

      const body = await readBody(req)
      const { action, user } = body
      if (!action || !user) {
        sendJson(res, 400, { error: 'action and user are required' })
        return
      }

      if (action === 'add-user') {
        if (!room.users.find((u) => u.id === user.id)) {
          room.users.push(user)
        }
      } else if (action === 'remove-user') {
        room.users = room.users.filter((u) => u.id !== user.id)
      } else {
        sendJson(res, 400, { error: 'Invalid action' })
        return
      }

      rooms.set(roomId, room)
      sendJson(res, 200, { room })
      return
    }

    sendJson(res, 404, { error: 'Not found' })
  } catch (error) {
    console.error('HTTP handler error:', error)
    sendJson(res, 500, { error: error.message || 'Internal server error' })
  }
}

;(async () => {
  const server = createServer((req, res) => {
    handleHttp(req, res)
  })

  const allowedOrigin = process.env.NEXT_PUBLIC_CLIENT_ORIGIN || 'http://localhost:3000'

  const io = new Server(server, {
    cors: {
      origin: allowedOrigin,
      methods: ['GET', 'POST']
    }
  })

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id)

    socket.on('join-room', ({ roomId, user }) => {
      if (!roomId || !user || !user.id || !user.name) {
        console.error('Invalid join-room data:', { roomId, user })
        socket.emit('error', { message: 'Invalid room or user data' })
        return
      }

      const normalizedRoomId = normalizeRoomId(roomId)
      console.log(`User ${user.name} joining room ${normalizedRoomId}`)

      socket.join(normalizedRoomId)
      socket.roomId = normalizedRoomId
      socket.userId = user.id

      userSockets.set(user.id, socket.id)

      if (!rooms.has(normalizedRoomId)) {
        rooms.set(
          normalizedRoomId,
          createRoomRecord({ roomId: normalizedRoomId, user: null })
        )
      }

      const room = rooms.get(normalizedRoomId)

      if (!room.users.find((u) => u.id === user.id)) {
        room.users.push(user)
      }

      socket.to(normalizedRoomId).emit('user-joined', { user })
      socket.emit('room-state', room)

      console.log(
        `Room ${normalizedRoomId} users:`,
        room.users.map((u) => u.name)
      )
    })

    socket.on('code-change', ({ roomId, code, cursor }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      if (rooms.has(normalizedRoomId)) {
        rooms.get(normalizedRoomId).code = code
        socket.to(normalizedRoomId).emit('code-update', { code, cursor })
      }
    })

    socket.on('language-change', ({ roomId, language }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      if (rooms.has(normalizedRoomId)) {
        rooms.get(normalizedRoomId).language = language
        socket.to(normalizedRoomId).emit('language-update', { language })
      }
    })

    socket.on('input-change', ({ roomId, input }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      if (rooms.has(normalizedRoomId)) {
        rooms.get(normalizedRoomId).input = input
        socket.to(normalizedRoomId).emit('input-update', { input })
      }
    })

    socket.on('user-typing', ({ roomId, userId, isTyping }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      socket.to(normalizedRoomId).emit('user-typing', { userId, isTyping })
    })

    socket.on('cursor-change', ({ roomId, userId, name, color, lineNumber, column }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      if (!userId || lineNumber == null || column == null) return
      if (lineNumber < 1 || column < 1) return
      socket.to(normalizedRoomId).emit('cursor-update', {
        userId,
        name,
        color,
        lineNumber,
        column
      })
    })

    socket.on('execution-start', ({ roomId, userId, userName }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      const room = rooms.get(normalizedRoomId)
      if (!room) return
      room.isRunning = true
      socket.to(normalizedRoomId).emit('execution-update', {
        status: 'running',
        userId,
        userName,
        isRunning: true
      })
    })

    socket.on('execution-result', ({ roomId, output, error, userId, userName }) => {
      const normalizedRoomId = normalizeRoomId(roomId)
      const room = rooms.get(normalizedRoomId)
      if (!room) return

      const displayOutput = error ? `Error: ${error}` : (output || '')
      room.output = displayOutput
      room.isRunning = false

      socket.to(normalizedRoomId).emit('execution-update', {
        status: 'done',
        userId,
        userName,
        output: displayOutput,
        error: error || null,
        isRunning: false
      })
    })

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id)

      if (socket.roomId && socket.userId) {
        const room = rooms.get(socket.roomId)
        if (room) {
          room.users = room.users.filter((u) => u.id !== socket.userId)
          socket.to(socket.roomId).emit('user-left', { userId: socket.userId })
        }
        userSockets.delete(socket.userId)
      }
    })
  })

  const port = process.env.PORT || 3001
  server.listen(port, () => {
    console.log(`> WebSocket + rooms API running on http://localhost:${port}`)
  })

  server.on('error', (error) => {
    console.error('Server error:', error)
  })

  process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error)
  })

  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason)
  })
})().catch((error) => {
  console.error('Failed to start WebSocket server:', error)
  process.exit(1)
})
