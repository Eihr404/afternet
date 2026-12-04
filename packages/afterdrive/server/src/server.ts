import 'dotenv/config';
import express from 'express';
import path from 'path';
import { getConfig, UserService } from '@afternet/core';
import { db } from './db';
import { runMigrations } from './db/migrations';
import { createAuthRouter } from './routes/auth';
import { createFilesRouter } from './routes/files';

// Load and validate configuration
const config = getConfig();
const PORT = config.afterdrivePort;
const JWT_SECRET = config.jwtSecret;

// Run database migrations
runMigrations(db);

// Instantiate UserService from Core
const userService = new UserService(db, JWT_SECRET);

// Create Express app
const app = express();

// Middleware
app.use(express.json());

// API routes
app.use('/api/auth', createAuthRouter(userService));
app.use('/api/files', createFilesRouter(db, JWT_SECRET));

// Serve compiled client (Vite output) — relative path from server root
const clientDistPath = path.resolve(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDistPath));

// SPA fallback: send index.html for all non-API routes
app.get('*', (_req, res) => {
  const indexPath = path.join(clientDistPath, 'index.html');
  res.sendFile(indexPath);
});

// Start the server — bind to 0.0.0.0 so it's reachable from any device on the LAN
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[AfterDrive] Server running at http://0.0.0.0:${PORT}`);
  console.log(`[AfterDrive] LAN: http://<your-ip>:${PORT}`);
});

export { app };
