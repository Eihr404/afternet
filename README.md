# AfterNet

Local communication and file-sharing infrastructure for offline LAN operation.

Built for **Kiroween 2026** — Skeleton Crew category.

---

## Problem

Organizations depend on cloud services for internal communication and file sharing. When Internet connectivity fails, those services become unavailable. AfterNet eliminates that dependency by running equivalent capabilities entirely within the local network.

---

## Architecture

```
                      LAN  (no Internet required)

[Browser / Mobile] ─────────────────────────────────────
                                                        |
           +-------------------------------------------+
           |             AfterNet Server               |
           |                                           |
     +-----+-----+                       +-----+-----+ |
     | AfterMail |                       | AfterDrive| |
     |  :3001    |                       |  :3002    | |
     +-----+-----+                       +-----+-----+ |
           |                                   |       |
     +-----+-----------------------------------+-----+ |
     |              @afternet/core                   | |
     |   auth  jwt  users  db  middleware            | |
     +-----------------------------------------------+ |
           |                                   |       |
     aftermail.db                      afterdrive.db   |
                                       uploads/        |
           +-------------------------------------------+
```

- **AfterMail** — real-time private messaging (Express + Socket.IO + React)
- **AfterDrive** — file upload and download (Express + multer + React)
- **@afternet/core** — shared library: bcrypt, JWT, UserService, DB factory, auth middleware

Each application is fully independent and can run without the other.

---

## Technologies

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Server framework | Express |
| Real-time | Socket.IO (AfterMail only) |
| File uploads | multer (AfterDrive only) |
| Database | SQLite via better-sqlite3 |
| Auth — passwords | bcrypt |
| Auth — sessions | JWT (jsonwebtoken) |
| Frontend build | Vite |
| Frontend framework | React + TypeScript |
| Package management | npm workspaces |

---

## Repository Structure

```
afternet/
├── packages/
│   ├── core/                    # @afternet/core — shared library
│   ├── aftermail/
│   │   ├── server/              # Express + Socket.IO backend (port 3001)
│   │   └── client/              # React + Vite frontend
│   └── afterdrive/
│       ├── server/              # Express backend (port 3002)
│       └── client/              # React + Vite frontend
├── data/                        # SQLite files (gitignored)
├── uploads/                     # Uploaded files (gitignored)
├── .kiro/                       # Kiro AI configuration (Steering, Specs, Hooks)
├── .env.example
└── package.json
```

---

## Features

**AfterMail**
- User registration and login
- List of registered users on the LAN
- Real-time private messaging via Socket.IO
- Persistent message history (survives server restart)

**AfterDrive**
- User registration and login
- File upload (up to 50 MB by default, configurable)
- Shared file listing with owner, size, and upload date
- Authenticated file download (JWT required, token never in URL)
- Files persist across server restarts

---

## Prerequisites

- Node.js >= 18 (tested on v24)
- npm >= 9
- Git

No Python or native build tools required (better-sqlite3 ships prebuilt binaries).

---

## Installation

```bash
git clone https://github.com/Eihr404/afternet.git
cd afternet
npm install
```

---

## Environment Configuration

```bash
cp .env.example .env
```

Generate a random JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output as `JWT_SECRET` in `.env`.

| Variable | Default | Description |
|---|---|---|
| `JWT_SECRET` | — | **Required.** Random secret for JWT signing. |
| `BCRYPT_ROUNDS` | `10` | bcrypt work factor. |
| `AFTERMAIL_PORT` | `3001` | AfterMail server port. |
| `AFTERDRIVE_PORT` | `3002` | AfterDrive server port. |
| `MAX_FILE_SIZE` | `52428800` | Max upload size in bytes (50 MB). |

---

## Build

```bash
npm run build
```

Compiles in order: core → aftermail/server → aftermail/client → afterdrive/server → afterdrive/client.

---

## Running AfterMail

```bash
npm start -w packages/aftermail/server
```

Open: `http://localhost:3001`

## Running AfterDrive

```bash
npm start -w packages/afterdrive/server
```

Open: `http://localhost:3002`

## Running Both Applications

```bash
npm start
```

---

## Access from Other LAN Devices

Both servers bind to `0.0.0.0`. From any device on the same network:

```
http://<server-ip>:3001   # AfterMail
http://<server-ip>:3002   # AfterDrive
```

Find your server IP: `ipconfig` (Windows) or `ip addr` (Linux/macOS).

---

## Offline Operation

Once `npm install` has been run, AfterNet operates with zero Internet connectivity:

- Servers start with no outbound connections.
- Frontend bundles contain no CDN references, remote fonts, or external scripts.
- All API calls use relative URLs.

**Connectivity model:**
- No Internet + LAN active: full functionality
- No LAN (devices isolated): clients cannot reach the server
- Server stopped: no service (expected behavior)

---

## Testing

```bash
npm test
```

Runs @afternet/core unit and property-based tests (Jest + fast-check).

Manual check — verify JWT auth:
```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"secret123"}'

# Protected route without token (expect 401)
curl http://localhost:3001/api/users

# Protected route with token
curl http://localhost:3001/api/users \
  -H "Authorization: Bearer <token-from-login>"
```

---

## Known Limitations

- No end-to-end encryption. Data is stored in plaintext SQLite.
- No file deletion, renaming, or per-user access control.
- No user roles or admin panel.
- No automatic LAN device discovery.
- Registration is open to anyone who can reach the server.
- AfterMail and AfterDrive have separate user databases — accounts are not shared.

---

## Security Considerations

- Passwords hashed with bcrypt (10 rounds). Plaintext never stored.
- JWT secrets from environment variables, never committed.
- Uploaded files stored under UUID filenames; original name in DB only.
- File download requires JWT in `Authorization` header — never in URL.
- Residual risks: no file type enforcement; intended for trusted LAN, not public Internet.

---

## Kiro Development Workflow

Built collaboratively using [Kiro](https://kiro.dev). The `.kiro/` directory is versioned:

- **`steering/`** — Always-on context guiding every Kiro session.
- **`specs/afternet-mvp/`** — `requirements.md`, `design.md`, `tasks.md` — incremental task execution.
- **`hooks/`** — Agent Hooks automating quality and security checks after each task.

Property-based testing (fast-check) validates Core's auth utilities against universal correctness properties.

---

## License

MIT — see [LICENSE](LICENSE).
