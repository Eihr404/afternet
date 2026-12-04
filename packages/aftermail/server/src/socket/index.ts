import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyToken, DB } from '@afternet/core';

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

interface SocketData {
  username: string;
}

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, {}, SocketData>;

// In-memory registry of connected sockets by username
const activeSockets = new Map<string, Set<TypedSocket>>();

export function attachSocketIO(httpServer: HTTPServer, db: DB, jwtSecret: string): Server {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, {}, SocketData>(httpServer, {
    cors: {
      origin: '*', // Allow all origins on the LAN
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket: TypedSocket) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      socket.disconnect(true);
      return;
    }

    try {
      const payload = verifyToken(token, jwtSecret);
      socket.data.username = payload.sub;

      // Register socket in the active registry
      if (!activeSockets.has(payload.sub)) {
        activeSockets.set(payload.sub, new Set());
      }
      activeSockets.get(payload.sub)!.add(socket);

      console.log(`[Socket.IO] User connected: ${payload.sub}`);

      // Handle send-message event
      socket.on('send-message', ({ to, body }) => {
        const from = socket.data.username;

        if (!to || !body) {
          return; // Silently ignore malformed messages
        }

        // Insert into database
        const stmt = db.prepare('INSERT INTO messages (sender, recipient, body) VALUES (?, ?, ?)');
        const info = stmt.run(from, to, body.trim());
        const messageId = Number(info.lastInsertRowid);

        const messagePayload = {
          id: messageId,
          from,
          to,
          body: body.trim(),
          created_at: Math.floor(Date.now() / 1000),
        };

        // Emit to all recipient's connected sockets
        const recipientSockets = activeSockets.get(to);
        if (recipientSockets) {
          recipientSockets.forEach(s => s.emit('private-message', messagePayload));
        }

        // Also emit to sender's other connected sockets (multi-device support)
        const senderSockets = activeSockets.get(from);
        if (senderSockets) {
          senderSockets.forEach(s => {
            if (s.id !== socket.id) {
              s.emit('private-message', messagePayload);
            }
          });
        }
      });

      socket.on('disconnect', () => {
        const username = socket.data.username;
        const userSockets = activeSockets.get(username);
        if (userSockets) {
          userSockets.delete(socket);
          if (userSockets.size === 0) {
            activeSockets.delete(username);
          }
        }
        console.log(`[Socket.IO] User disconnected: ${username}`);
      });
    } catch (err) {
      console.error('[Socket.IO] JWT verification failed:', err);
      socket.disconnect(true);
    }
  });

  return io;
}
