import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { getConfig, UserService } from '@afternet/core';
import { db } from './db';
import { runMigrations } from './db/migrations';
import { createAuthRouter } from './routes/auth';
import { createUsersRouter } from './routes/users';
import { createMessagesRouter } from './routes/messages';
import { attachSocketIO } from './socket';

// Load and validate configuration
const config = getConfig();
const PORT = config.aftermailPort;
const JWT_SECRET = config.jwtSecret;

// Run database migrations
runMigrations(db);

// Instantiate UserService from Core — registers, logins, and user queries go through it
const userService = new UserService(db, JWT_SECRET);

// Create Express app
const app = express();
const httpServer = createServer(app);

// Middleware
app.use(express.json());

// API routes
app.use('/api/auth', createAuthRouter(userService));
app.use('/api/users', createUsersRouter(userService, JWT_SECRET));
app.use('/api/messages', createMessagesRouter(db, JWT_SECRET));

// Attach Socket.IO
attachSocketIO(httpServer, db, JWT_SECRET);

// Serve compiled client (Vite output) — relative path from server dist
const clientDistPath = path.resolve(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDistPath));

// SPA fallback: send index.html for all non-API routes
app.get('*', (_req, res) => {
  const indexPath = path.join(clientDistPath, 'index.html');
  res.sendFile(indexPath);
});

// Start the server — bind to 0.0.0.0 so it's reachable from any device on the LAN
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[AfterMail] Server running at http://0.0.0.0:${PORT}`);
  console.log(`[AfterMail] LAN: http://<your-ip>:${PORT}`);
});

export { app, httpServer };
