---
inclusion: always
---

# AfterNet — Technology

## Stack

| Layer | Technology | Rationale |
|---|---|---|
| Runtime | Node.js | Single runtime for all server components |
| Language | TypeScript | Type safety across Core, AfterMail, and AfterDrive |
| Server framework | Express | Minimal, well-understood HTTP server |
| Real-time | Socket.IO | Handles reconnections and rooms; used by AfterMail only |
| File uploads | multer | Multipart form handling for AfterDrive |
| Database | SQLite (better-sqlite3) | Serverless, single-file, no external process required |
| Auth — passwords | bcrypt | Secure password hashing; never store plaintext |
| Auth — sessions | JWT (jsonwebtoken) | Stateless tokens; validated on REST routes and Socket.IO connections |
| Frontend build | Vite | Fast dev server and production build; works fully offline after install |
| Frontend framework | React + TypeScript | Component-based UI for both applications |
| Package management | npm workspaces | Monorepo dependency management without external tooling |

## Ports

| Application | Default port | Environment variable |
|---|---|---|
| AfterMail | 3001 | `AFTERMAIL_PORT` |
| AfterDrive | 3002 | `AFTERDRIVE_PORT` |

Both ports are configurable via environment variables. The defaults apply when the variable is not set.

## Architecture Constraints

- All servers bind to `0.0.0.0` so they are reachable from any device on the LAN.
- Frontend clients use relative URLs only. No hardcoded `localhost` or IP addresses in client code.
- Each application's compiled frontend is served by its own Express server. No separate static hosting is needed.
- Each application uses its own SQLite database file. The two applications share no database.
- Database files and uploaded files are stored outside the source tree (in `data/` and `uploads/` at the repository root) and are excluded from version control.

## User Registration

Registration is open to anyone on the local network. No invitation system, roles, or admin approval are implemented. Any user who can reach the server can create an account.

## Security

- Passwords are hashed with bcrypt before storage. The plaintext password is never logged or persisted.
- JWT secrets are loaded from environment variables. They are never hardcoded in source files and never committed to the repository.
- JWT tokens are validated on every protected REST route via shared middleware from AfterNet Core.
- Socket.IO connections authenticate by passing the JWT in the handshake `auth` object. The server rejects connections with missing or invalid tokens.
- Uploaded files are stored under a server-generated UUID filename. The original filename is kept only as metadata in the database.
- File upload size is limited server-side (configurable via environment variable; default 50 MB).
- `.env` files, `data/`, and `uploads/` are listed in `.gitignore`.

## Offline Operation

AfterNet must function with zero Internet access once dependencies are installed. This means:

- No CDN references in HTML or JavaScript bundles.
- No runtime calls to external APIs, analytics, telemetry, or update services.
- All npm dependencies must be installable from the local `node_modules` cache; no packages that phone home at runtime.
- Vite builds assets into the server's `public/` directory; Express serves them statically.
- Fonts, icons, and any visual assets are either bundled or omitted.

Before submitting, verify the application starts and operates fully with the network interface disabled.

## Running the Applications

Each application can be started independently:

```
# AfterMail only
npm run dev --workspace=packages/aftermail

# AfterDrive only
npm run dev --workspace=packages/afterdrive

# Both applications simultaneously
npm run dev
```

Production start follows the same pattern with `npm start`.

## Testing Strategy

The MVP prioritizes functional correctness over automated test coverage. The following manual checks define "done" for each phase:

| Check | Tool |
|---|---|
| Core compiles and exports are importable | TypeScript compiler |
| Login returns a valid JWT | curl / REST client |
| Protected routes reject missing or invalid tokens | curl / REST client |
| Two browsers exchange messages in real time | Browser on LAN |
| Message history loads correctly on reconnect | Browser on LAN |
| File upload stores file on disk and metadata in DB | curl / browser |
| File download retrieves correct file | Browser on LAN |
| All features work from a mobile device on the same LAN | Mobile browser |
| Application starts and operates with network disabled | Local test |

Automated unit tests for Core's auth utilities (hash, verify, JWT sign/verify) are desirable but not required for the MVP.
