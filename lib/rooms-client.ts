
function getSocketBase() {
  return (process.env.NEXT_PUBLIC_SOCKET_URL || '').replace(/\/$/, '')
}

export async function createRoomApi(body: {
  userId: string
  userName: string
  userColor: string
  roomIdOverride?: string
}) {
  const base = getSocketBase()
  return fetch(base ? `${base}/rooms` : '/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
}

export async function getRoomApi(roomId: string) {
  const base = getSocketBase()
  const id = roomId.toUpperCase()
  return fetch(
    base ? `${base}/rooms/${encodeURIComponent(id)}` : `/api/rooms?id=${encodeURIComponent(id)}`,
    { cache: 'no-store' }
  )
}

export async function patchRoomUserApi(
  roomId: string,
  action: 'add-user' | 'remove-user',
  user: { id: string; name: string; color: string }
) {
  const base = getSocketBase()
  const id = roomId.toUpperCase()
  if (base) {
    return fetch(`${base}/rooms/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, user }),
      cache: 'no-store',
    })
  }
  return fetch('/api/rooms', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId: id, action, user }),
    cache: 'no-store',
  })
}
  
export function warmupRealtimeServer() {
  const base = getSocketBase()
  if (!base || typeof window === 'undefined') return
  fetch(`${base}/health`, { cache: 'no-store' }).catch(() => {})
}
