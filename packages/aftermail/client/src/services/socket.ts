import { io, Socket } from 'socket.io-client';

interface ServerToClientEvents {
  'private-message': (payload: {
    id: number;
    from: string;
    to: string;
    body: string;
    created_at: number;
  }) => void;
}

interface ClientToServerEvents {
  'send-message': (payload: { to: string; body: string }) => void;
}

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export function connectSocket(token: string): Socket<ServerToClientEvents, ClientToServerEvents> {
  if (socket && socket.connected) {
    return socket;
  }

  socket = io({
    auth: { token },
  });

  socket.on('connect', () => {
    console.log('[Socket.IO] Connected');
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket.IO] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.error('[Socket.IO] Connection error:', err.message);
  });

  return socket;
}

export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
