import { NextRequest, NextResponse } from 'next/server'

function getSocketServerUrl() {
  return (
    process.env.SOCKET_SERVER_URL ||
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    'http://localhost:3001'
  ).replace(/\/$/, '')
}

async function proxyToSocketServer(
  path: string,
  init?: RequestInit
): Promise<NextResponse> {
  const base = getSocketServerUrl()
  const url = `${base}${path}`

  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      cache: 'no-store',
    })

    const data = await response.json().catch(() => ({}))
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error('Socket server proxy error:', error)
    return NextResponse.json(
      {
        error:
          'Realtime server is unavailable. Start it with: node server.js (or npm run start:ws)',
      },
      { status: 503 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    return proxyToSocketServer('/rooms', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  } catch (error) {
    console.error('Create room error:', error)
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roomId = searchParams.get('id')

    if (!roomId) {
      return NextResponse.json({ error: 'Room ID is required' }, { status: 400 })
    }

    return proxyToSocketServer(`/rooms/${encodeURIComponent(roomId.toUpperCase())}`)
  } catch (error) {
    console.error('Get room error:', error)
    return NextResponse.json({ error: 'Failed to get room' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { roomId, ...updates } = body

    if (!roomId) {
      return NextResponse.json({ error: 'Room ID is required' }, { status: 400 })
    }

    return proxyToSocketServer(`/rooms/${encodeURIComponent(String(roomId).toUpperCase())}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  } catch (error) {
    console.error('Update room error:', error)
    return NextResponse.json({ error: 'Failed to update room' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { roomId, action, user } = body

    if (!roomId || !action || !user) {
      return NextResponse.json(
        { error: 'Room ID, action, and user are required' },
        { status: 400 }
      )
    }

    return proxyToSocketServer(`/rooms/${encodeURIComponent(String(roomId).toUpperCase())}`, {
      method: 'PATCH',
      body: JSON.stringify({ action, user }),
    })
  } catch (error) {
    console.error('Update room users error:', error)
    return NextResponse.json(
      { error: 'Failed to update room users' },
      { status: 500 }
    )
  }
}
