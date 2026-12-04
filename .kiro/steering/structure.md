---
inclusion: always
---

# AfterNet — Structure

## Repository Layout

```
afternet/
├── package.json                        # Workspace root — defines npm workspaces
├── .npmrc                              # npm configuration
├── .gitignore                          # Excludes .env, data/, uploads/, node_modules/
├── README.md
│
├── packages/
│   ├── core/                           # @afternet/core — shared library
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── config/
│   │       │   └── index.ts            # Environment variables and defaults
│   │       ├── db/
│   │       │   ├── index.ts            # SQLite connection factory (WAL mode)
│   │       │   └── migrations/         # Table creation scripts
│   │       ├── auth/
│   │       │   ├── hash.ts             # bcrypt hashPassword / verifyPassword
│   │       │   └── jwt.ts              # signToken / verifyToken
│   │       ├── users/
│   │       │   ├── user.model.ts       # User type + SQLite queries
│   │       │   └── user.service.ts     # register, login, findById, listUsers
│   │       ├── middleware/
│   │       │   └── auth.middleware.ts  # Express middleware: validates JWT, attaches user to req
│   │       └── index.ts                # Public exports for the package
│   │
│   ├── aftermail/
│   │   ├── package.json                # Declares dependency on @afternet/core
│   │   ├── server/
│   │   │   ├── tsconfig.json
│   │   │   └── src/
│   │   │       ├── index.ts            # Express + Socket.IO entry point; serves compiled client
│   │   │       ├── routes/
│   │   │       │   └── auth.routes.ts  # POST /api/register, POST /api/login
│   │   │       ├── messages/
│   │   │       │   ├── message.model.ts    # Message type + SQLite queries
│   │   │       │   ├── message.service.ts  # saveMessage, getHistory
│   │   │       │   └── message.socket.ts   # Socket.IO event handlers
│   │   │       └── db/
│   │   │           └── aftermail.db.ts     # Opens aftermail SQLite instance via Core
│   │   └── client/
│   │       ├── index.html
│   │       ├── vite.config.ts
│   │       ├── tsconfig.json
│   │       └── src/
│   │           ├── main.tsx
│   │           ├── App.tsx
│   │           ├── pages/
│   │           │   ├── Login.tsx       # Registration and login form
│   │           │   └── Chat.tsx        # User list + message panel
│   │           ├── components/
│   │           │   ├── UserList.tsx
│   │           │   └── MessagePanel.tsx
│   │           └── services/
│   │               └── socket.ts       # Socket.IO client setup (relative URL)
│   │
│   └── afterdrive/
│       ├── package.json                # Declares dependency on @afternet/core
│       ├── server/
│       │   ├── tsconfig.json
│       │   └── src/
│       │       ├── index.ts            # Express entry point; serves compiled client
│       │       ├── routes/
│       │       │   ├── auth.routes.ts  # POST /api/register, POST /api/login
│       │       │   └── files.routes.ts # POST /api/files, GET /api/files, GET /api/files/:id
│       │       ├── files/
│       │       │   ├── file.model.ts       # File metadata type + SQLite queries
│       │       │   ├── file.service.ts     # saveFileMetadata, listFiles, getFile
│       │       │   └── upload.middleware.ts # multer config: UUID filename, size limit
│       │       └── db/
│       │           └── afterdrive.db.ts    # Opens afterdrive SQLite instance via Core
│       └── client/
│           ├── index.html
│           ├── vite.config.ts
│           ├── tsconfig.json
│           └── src/
│               ├── main.tsx
│               ├── App.tsx
│               ├── pages/
│               │   ├── Login.tsx       # Registration and login form
│               │   └── Drive.tsx       # File list + upload panel
│               ├── components/
│               │   ├── FileList.tsx
│               │   └── UploadPanel.tsx
│               └── services/
│                   └── api.ts          # fetch wrapper using relative URLs
│
├── data/                               # SQLite database files (gitignored)
│   ├── aftermail.db
│   └── afterdrive.db
│
└── uploads/                            # Files uploaded to AfterDrive (gitignored)
```

## Component Responsibilities

### AfterNet Core (`@afternet/core`)

Core is a library. It does not start a server, listen on any port, or run as a process. Applications import from it.

| Module | Exports | Responsibility |
|---|---|---|
| `config` | `getConfig()` | Reads environment variables; provides typed defaults for port, DB paths, JWT secret, upload limits |
| `db` | `createDatabase(path)` | Opens a SQLite connection in WAL mode; runs pending migrations before returning |
| `auth/hash` | `hashPassword`, `verifyPassword` | bcrypt operations; abstracted so callers never handle bcrypt directly |
| `auth/jwt` | `signToken`, `verifyToken` | JWT creation and validation using the configured secret |
| `users` | `UserService` | `register`, `login`, `findById`, `listUsers` — all user lifecycle operations |
| `middleware` | `requireAuth` | Express middleware that reads the `Authorization` header, verifies the JWT, and attaches `req.user` |

### AfterMail

AfterMail uses Core for user management and authentication. It owns the messaging domain entirely.

The server opens its own SQLite database via Core's `createDatabase`, runs AfterMail-specific migrations (users table, messages table), and starts an Express server with Socket.IO. The compiled React client is served as static files from the same Express process.

The client connects to Socket.IO using a relative URL so it works from any device on the LAN without configuration.

Authentication flow: register or log in via REST → receive JWT → pass JWT in Socket.IO handshake `auth` object → server validates token before accepting the connection.

### AfterDrive

AfterDrive uses Core for user management and authentication. It owns the file storage domain entirely.

The server opens its own SQLite database, runs AfterDrive-specific migrations (users table, files table), and starts an Express server. multer stores uploaded files in `uploads/` under a UUID filename. The original filename, MIME type, size, owner, and upload timestamp are stored as metadata in SQLite. The compiled React client is served as static files from the same Express process.

The client uses a simple fetch wrapper with relative URLs for all API calls.

## AfterNet Core Reuse Pattern

Both applications follow the same integration pattern:

1. Import `createDatabase` from Core and open the application's own `.db` file.
2. Import `UserService` from Core and instantiate it with the database connection.
3. Mount Core's `requireAuth` middleware on all protected routes.
4. Import `signToken` from Core and return it to the client on successful login.

This pattern means user registration, login, password hashing, token signing, and route protection are implemented once in Core and never duplicated.

## Key Boundaries

- **Core never imports from AfterMail or AfterDrive.** The dependency flows in one direction only.
- **AfterMail and AfterDrive do not import from each other.** They are fully independent.
- **Each application owns its database schema.** Core provides the connection factory and the users module; each app defines its own additional tables.
- **No shared state at runtime.** The applications communicate only through the LAN network, not through shared memory, shared files, or shared databases.
