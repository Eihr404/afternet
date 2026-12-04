# Design Document

## Overview

AfterNet is a local-first communication and file-sharing platform structured as an npm workspaces monorepo. The MVP ships two independent Express applications — AfterMail (port 3001) and AfterDrive (port 3002) — plus a shared library (`@afternet/core`) that provides all authentication primitives. No runtime dependency on the Internet is required after `npm install`.

The key architectural decision is that `@afternet/core` owns every cryptographic operation. Both servers import from it rather than implementing their own hashing or JWT logic. Each server keeps its own SQLite database and its own static asset bundle; there is no shared runtime state between them.

---

## Architecture

```
afternet/                          ← npm workspaces root
├── packages/
│   ├── core/                      ← @afternet/core  (shared auth primitives)
│   ├── aftermail/
│   │   ├── server/                ← Express + Socket.IO  (port 3001)
│   │   └── client/                ← Vite + React  (served by MailServer)
│   └── afterdrive/
│       ├── server/                ← Express  (port 3002)
│       └── client/                ← Vite + React  (served by DriveServer)
├── data/                          ← SQLite files (gitignored)
│   ├── aftermail.db
│   └── afterdrive.db
└── uploads/                       ← AfterDrive disk files (gitignored)
```

**Request flow (MailServer example):**

```
Browser → GET /            → MailServer serves client/dist/index.html
Browser → POST /api/login  → MailServer → @afternet/core signToken → JWT → Browser
Browser → WS connect       → MailServer validates JWT (Core middleware)
Socket  → send-message     → MailServer → SQLite insert → emit to recipient socket
```

**Core reuse pattern:**

```
                  ┌──────────────────────────────┐
                  │        @afternet/core         │
                  │  hashPassword  verifyPassword │
                  │  signToken     verifyToken    │
                  │  requireAuth (Express MW)     │
                  └───────────┬──────────────────┘
                              │  imported by
              ┌───────────────┼───────────────┐
              ▼                               ▼
     MailServer (3001)               DriveServer (3002)
     own SQLite (WAL)                own SQLite (WAL)
     own Socket.IO                   own multer storage
```

---

## Components and Interfaces

### 1. @afternet/core

**Location:** `packages/core/src/`

**Responsibility:** Pure, stateless cryptographic utilities. No Express or database imports at the module level; the middleware factory is an optional export.

#### Sub-modules

| Module | Exports | Notes |
|--------|---------|-------|
| `config` | `getConfig()` | Reads `JWT_SECRET`, `BCRYPT_ROUNDS` from `process.env`; provides typed defaults |
| `auth/hash` | `hashPassword`, `verifyPassword` | Wraps bcrypt; `BCRYPT_ROUNDS` defaults to 10 |
| `auth/jwt` | `signToken`, `verifyToken` | Wraps jsonwebtoken; throws on invalid/expired |
| `middleware` | `requireAuth` | Express `RequestHandler` factory |
| `index` | re-exports all of the above | Single import surface for consumers |

#### Interfaces

```typescript
// auth/hash.ts
export function hashPassword(plaintext: string): Promise<string>;
export function verifyPassword(plaintext: string, hash: string): Promise<boolean>;

// auth/jwt.ts
export interface TokenPayload {
  sub: string;      // username
  iat?: number;
  exp?: number;
}

export function signToken(payload: Omit<TokenPayload, 'iat' | 'exp'>, secret: string, expiresIn?: string): string;
export function verifyToken(token: string, secret: string): TokenPayload;

// middleware.ts
import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
  user: TokenPayload;
}

export function requireAuth(secret: string): (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
```

#### Config

```typescript
// config.ts
export interface CoreConfig {
  jwtSecret: string;      // process.env.JWT_SECRET (required; no default)
  bcryptRounds: number;   // process.env.BCRYPT_ROUNDS || 10
}

export function getConfig(): CoreConfig;
```

---

### 2. MailServer

**Location:** `packages/aftermail/server/src/`

**Entry point:** `server.ts` — creates Express app, attaches Socket.IO, opens SQLite, runs migrations, registers routes, binds to `0.0.0.0:AFTERMAIL_PORT`.

#### Sub-modules

| Module | Responsibility |
|--------|---------------|
| `db/index.ts` | Opens `data/aftermail.db` with WAL mode; runs migrations |
| `db/migrations.ts` | `CREATE TABLE IF NOT EXISTS users …` and `messages …` |
| `routes/auth.ts` | `POST /api/register`, `POST /api/login` |
| `routes/users.ts` | `GET /api/users` (requireAuth) |
| `routes/messages.ts` | `GET /api/messages/:peer` (requireAuth) |
| `socket/index.ts` | Socket.IO server setup, JWT handshake guard, event handlers |

#### Database Schema

```sql
CREATE TABLE IF NOT EXISTS users (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT    NOT NULL UNIQUE,
  hash     TEXT    NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sender     TEXT    NOT NULL,
  recipient  TEXT    NOT NULL,
  body       TEXT    NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation
  ON messages (sender, recipient, created_at);
```

#### REST API

| Method | Path | Auth | Request body | Response |
|--------|------|------|-------------|---------|
| POST | `/api/register` | — | `{ username, password }` | 201 `{ message }` / 409 |
| POST | `/api/login` | — | `{ username, password }` | 200 `{ token }` / 401 |
| GET | `/api/users` | Bearer JWT | — | 200 `{ users: string[] }` |
| GET | `/api/messages/:peer` | Bearer JWT | — | 200 `{ messages: Message[] }` |

```typescript
interface Message {
  id: number;
  sender: string;
  recipient: string;
  body: string;
  created_at: number; // Unix timestamp
}
```

#### Socket.IO Protocol

```
Client handshake:
  { auth: { token: "<JWT>" } }

Server-to-client events:
  "private-message"  →  MessagePayload

Client-to-server events:
  "send-message"     ←  { to: string; body: string }

MessagePayload:
  { id: number; from: string; to: string; body: string; created_at: number }
```

**Connection guard:** The Socket.IO `connection` handler calls `verifyToken(socket.handshake.auth.token, secret)`. If it throws, the socket is disconnected with reason `"unauthorized"`. The decoded `sub` (username) is stored on `socket.data.username` for the lifetime of the connection.

**Active socket registry:** An in-memory `Map<string, Set<Socket>>` maps `username → connected sockets`. When a message is delivered, the server iterates the recipient's socket set and emits to each.

---

### 3. AfterMail Client

**Location:** `packages/aftermail/client/src/`

**Entry point:** `main.tsx` → `App.tsx`

#### Pages & Components

```
src/
├── pages/
│   ├── Login.tsx       ← register + login tabs; writes JWT to localStorage
│   └── Chat.tsx        ← user list + conversation panel
├── components/
│   ├── UserList.tsx    ← sidebar: list of registered users
│   ├── MessagePanel.tsx← selected conversation; message input
│   └── MessageBubble.tsx
└── services/
    ├── api.ts          ← fetch wrapper (relative URLs, injects Bearer token)
    └── socket.ts       ← Socket.IO client singleton; auth token from localStorage
```

#### State Model

```typescript
// App-level state (useState / prop drilling for MVP)
interface AppState {
  token: string | null;        // localStorage key: "aftermail_token"
  currentUser: string | null;
  selectedPeer: string | null;
  users: string[];
  messages: Message[];         // messages for current conversation
}
```

**Auth guard:** `App.tsx` reads `localStorage.getItem('aftermail_token')`, decodes it client-side (no signature check), and checks `exp`. If absent or expired, renders `<Login />`. Otherwise renders `<Chat />`.

**Socket initialization:** `services/socket.ts` creates the Socket.IO client once with `io({ auth: { token } })`. On `private-message` events, the client dispatches to the message list if `from === selectedPeer`.

---

### 4. DriveServer

**Location:** `packages/afterdrive/server/src/`

**Entry point:** `server.ts` — creates Express app, opens SQLite, runs migrations, configures multer, registers routes, binds to `0.0.0.0:AFTERDRIVE_PORT`.

#### Sub-modules

| Module | Responsibility |
|--------|---------------|
| `db/index.ts` | Opens `data/afterdrive.db` with WAL mode; runs migrations |
| `db/migrations.ts` | `CREATE TABLE IF NOT EXISTS users …` and `files …` |
| `routes/auth.ts` | `POST /api/register`, `POST /api/login` |
| `routes/files.ts` | `POST /api/files`, `GET /api/files`, `GET /api/files/:id` |
| `storage/multer.ts` | Configures multer with UUID filename generator and 50 MB limit |

#### Database Schema

```sql
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  username   TEXT    NOT NULL UNIQUE,
  hash       TEXT    NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS files (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  original_name TEXT    NOT NULL,
  disk_name     TEXT    NOT NULL UNIQUE,  -- UUID v4 filename
  uploader      TEXT    NOT NULL,
  size          INTEGER NOT NULL,
  created_at    INTEGER NOT NULL DEFAULT (unixepoch())
);
```

#### REST API

| Method | Path | Auth | Request body | Response |
|--------|------|------|-------------|---------|
| POST | `/api/register` | — | `{ username, password }` | 201 `{ message }` / 409 |
| POST | `/api/login` | — | `{ username, password }` | 200 `{ token }` / 401 |
| POST | `/api/files` | Bearer JWT | `multipart/form-data` file field `"file"` | 201 `{ file: FileMetadata }` / 413 |
| GET | `/api/files` | Bearer JWT | — | 200 `{ files: FileMetadata[] }` |
| GET | `/api/files/:id` | Bearer JWT | — | 200 file stream / 404 |

```typescript
interface FileMetadata {
  id: number;
  original_name: string;
  uploader: string;
  size: number;         // bytes
  created_at: number;   // Unix timestamp
}
```

#### Multer Configuration

```typescript
// storage/multer.ts
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.resolve('uploads')),
  filename: (_req, _file, cb) => cb(null, uuidv4()),
});

export const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE ?? '52428800') }, // 50 MB
});
```

---

### 5. AfterDrive Client

**Location:** `packages/afterdrive/client/src/`

**Entry point:** `main.tsx` → `App.tsx`

#### Pages & Components

```
src/
├── pages/
│   ├── Login.tsx       ← register + login tabs; writes JWT to localStorage
│   └── Drive.tsx       ← file list + upload panel
├── components/
│   ├── FileList.tsx    ← table of all shared files with download button
│   └── UploadPanel.tsx ← file input + submit; progress feedback
└── services/
    └── api.ts          ← fetch wrapper (relative URLs, injects Bearer token)
```

#### State Model

```typescript
interface DriveState {
  token: string | null;        // localStorage key: "afterdrive_token"
  currentUser: string | null;
  files: FileMetadata[];
  uploading: boolean;
  uploadError: string | null;
}
```

**Download flow:** `GET /api/files/:id` returns the file with `Content-Disposition: attachment; filename="<original_name>"`. The client creates a temporary `<a>` element and calls `.click()` to trigger the browser download dialog.

---

## Data Models

| Entity | Location | Key Fields |
|--------|----------|-----------|
| `User` (Mail) | `aftermail.db / users` | id, username, hash, created_at |
| `Message` | `aftermail.db / messages` | id, sender, recipient, body, created_at |
| `User` (Drive) | `afterdrive.db / users` | id, username, hash, created_at |
| `File` | `afterdrive.db / files` | id, original_name, disk_name (UUID), uploader, size, created_at |

---

## Error Handling

| Scenario | HTTP status | Detail |
|----------|------------|--------|
| Duplicate registration | 409 | `{ error: "Username already taken" }` |
| Wrong credentials | 401 | `{ error: "Invalid credentials" }` |
| Missing / invalid JWT (REST) | 401 | `{ error: "Unauthorized" }` |
| File too large | 413 | `{ error: "File exceeds size limit" }` |
| File not found | 404 | `{ error: "File not found" }` |
| Socket.IO invalid token | disconnect `"unauthorized"` | — |
| Unexpected server error | 500 | `{ error: "Internal server error" }` |

All error responses use the shape `{ error: string }`. Servers never expose stack traces in production responses.

---

## Configuration and Environment Variables

All environment variables are read at startup. If `JWT_SECRET` is absent the server exits with a non-zero code and a clear message.

| Variable | Used by | Default | Required |
|----------|---------|---------|---------|
| `JWT_SECRET` | Core, both servers | — | Yes |
| `BCRYPT_ROUNDS` | Core | `10` | No |
| `AFTERMAIL_PORT` | MailServer | `3001` | No |
| `AFTERDRIVE_PORT` | DriveServer | `3002` | No |
| `MAX_FILE_SIZE` | DriveServer | `52428800` (50 MB) | No |

A root `.env.example` file documents all variables. Each server loads `.env` via `dotenv` before any other import.

---

## Build and Development

### Root `package.json` scripts

```json
{
  "workspaces": ["packages/core", "packages/aftermail", "packages/afterdrive"],
  "scripts": {
    "dev":   "concurrently \"npm run dev -w packages/aftermail\" \"npm run dev -w packages/afterdrive\"",
    "start": "concurrently \"npm start -w packages/aftermail\" \"npm start -w packages/afterdrive\"",
    "build": "npm run build -w packages/core && npm run build -w packages/aftermail && npm run build -w packages/afterdrive"
  }
}
```

### Per-package scripts

| Package | `dev` | `build` | `start` |
|---------|-------|---------|---------|
| `@afternet/core` | `tsc --watch` | `tsc` | — |
| `aftermail` | `concurrently "tsc -w" "nodemon dist/server.js" "vite"` | `tsc && vite build` | `node dist/server.js` |
| `afterdrive` | `concurrently "tsc -w" "nodemon dist/server.js" "vite"` | `tsc && vite build` | `node dist/server.js` |

MailServer and DriveServer each copy (or reference) `client/dist` as their static assets directory via `express.static(path.join(__dirname, '../../client/dist'))`.

---

## Testing Strategy

Testing focuses on the one layer that contains reusable pure logic: `@afternet/core`.

**Property-based tests** (minimum 100 iterations each) cover the four cryptographic functions — `hashPassword`, `verifyPassword`, `signToken`, `verifyToken` — using a property-testing library (e.g., fast-check). These catch edge cases across the full input space (empty strings, unicode passwords, large payloads, etc.).

**Example-based unit tests** cover the Express `requireAuth` middleware with three representative cases: missing `Authorization` header, malformed/expired JWT, and a valid JWT (verifying the decoded payload is attached to the request).

**Integration tests** are deferred to manual verification or end-to-end scripts. The server routes, Socket.IO handlers, multer pipeline, and SQLite migrations all depend on external I/O and are tested by running the application directly. The key scenarios to verify manually are: registration/login for both apps, real-time message delivery in AfterMail, and file upload/download round-trip in AfterDrive.

**Offline compliance** is verified by grepping compiled bundle outputs for external URL patterns (CDN, googleapis, etc.) as a CI step.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Password hash round-trip

*For any* plaintext password string, hashing it with `hashPassword` and then verifying the original plaintext with `verifyPassword` SHALL return `true`.

**Validates: Requirements 2.1, 2.2**

---

### Property 2: Wrong password does not verify

*For any* two distinct plaintext strings A and B, verifying A against the hash of B with `verifyPassword` SHALL return `false`.

**Validates: Requirements 2.1, 2.2**

---

### Property 3: JWT sign/verify round-trip

*For any* payload object (with a string `sub` field) and any non-empty secret string, signing the payload with `signToken` and then decoding it with `verifyToken` using the same secret SHALL return an object whose `sub` field equals the original payload's `sub`.

**Validates: Requirements 2.3, 2.4**

---

### Property 4: Tampered JWT is rejected

*For any* valid JWT string, mutating any single character in the token (header, payload, or signature segment) SHALL cause `verifyToken` to throw an error.

**Validates: Requirements 2.5**

---

### Property 5: Wrong secret is rejected

*For any* valid JWT signed with secret S1, calling `verifyToken` with a different secret S2 (where S2 ≠ S1) SHALL throw an error.

**Validates: Requirements 2.5**

---

### Property 6: Uploaded files receive UUID disk names

*For any* file upload request accepted by DriveServer, the `disk_name` stored in the database SHALL be a valid UUID v4 string that differs from the `original_name` field.

**Validates: Requirements 5.6, 7.5**

