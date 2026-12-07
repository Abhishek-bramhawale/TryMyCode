import { io, Socket } from 'socket.io-client'
// Note: Toast notifications will be handled by components using the custom toast hook

let socket: Socket | null = null

export function initializeSocket() {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      timeout: 5000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    })

    socket.on('connect', () => {
      console.log('Connected to WebSocket server')
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server')
    })

    socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error)
    })

    socket.on('error', (error) => {
      console.error('WebSocket error:', error)
    })
  }

  return socket
}

export function getSocket(): Socket | null {
  return socket
}


export function emitCodeChange(
  roomId: string,
  code: string,
  cursor?: { lineNumber: number; column: number; userId: string; name: string; color: string }
) {
  const socket = getSocket()
  if (socket && socket.connected) {
    socket.emit('code-change', { roomId, code, cursor })
  }
}


 export  function emitLanguageChange(roomId:string,language:string  ){
 const socket=getSocket()
   if(socket && socket.connected){
 socket.emit( 'language-change' ,{ roomId:roomId,language  } )
  } 
}



 export   function emitInputChange( roomId:string , input :string ){
   const socket = getSocket()
   if(socket&&socket.connected){
 socket.emit('input-change',{ roomId ,input})
   }
}


 export function  emitUserTyping( roomId:string , userId:string , isTyping:boolean){
  const socket= getSocket( )
   if( socket && socket.connected  ) {
     socket.emit('user-typing' , {roomId,userId ,isTyping } )
   } 
 }

export function emitCursorChange(
  roomId: string,
  payload: {
    userId: string
    name: string
    color: string
    lineNumber: number
    column: number
  }
) {
  const socket = getSocket()
  if (socket && socket.connected) {
    socket.emit('cursor-change', { roomId, ...payload })
  }
}

export function emitExecutionStart(
  roomId: string,
  payload: { userId: string; userName: string }
) {
  const socket = getSocket()
  if (socket && socket.connected) {
    socket.emit('execution-start', { roomId, ...payload })
  }
}

export function emitExecutionResult(
  roomId: string,
  payload: {
    userId: string
    userName: string
    output: string
    error: string | null
  }
) {
  const socket = getSocket()
  if (socket && socket.connected) {
    socket.emit('execution-result', { roomId, ...payload })
  }
}
