# Implementation Plan: AfterNet MVP

## Overview

Build the AfterNet monorepo in eight dependency-ordered phases: monorepo foundation, shared core library, AfterMail server, AfterMail client, AfterDrive server, AfterDrive client, application integration, and final verification. Each phase produces fully integrated, working code before the next phase begins.

## Tasks

- [x] 1. Scaffold monorepo foundation
  - Create `package.json` at repo root with `"workspaces": ["packages/core", "packages/aftermail/server", "packages/aftermail/client", "packages/afterdrive/server", "packages/afterdrive/client"]` and placeholder `dev`, `build`, `start` scripts
  - Create `.npmrc` with `save-exact=true`
  - Create `.gitignore` listing `node_modules`, `dist`, `data/`, `uploads/`, `.env`
  - Create `.env.example` documenting `JWT_SECRET`, `BCRYPT_ROUNDS`, `AFTERMAIL_PORT`, `AFTERDRIVE_PORT`, `MAX_FILE_SIZE`
  - Create placeholder `package.json` files in each of the five workspace directories (`packages/core`, `packages/aftermail/server`, `packages/aftermail/client`, `packages/afterdrive/server`, `packages/afterdrive/client`) with correct package names and empty scripts
  - _Requirements: 1.1, 1.6, 1.7, 7.3, 7.4_

- [x] 2. Implement `@afternet/core`
  - [x] 2.1 Set up core package scaffolding
    - Add `tsconfig.json` targeting ES2020 with `"outDir": "dist"`, `"declaration": true`, `"strict": true`
    - Add `package.json` with `name: "@afternet/core"`, `main: "dist/index.js"`, `types: "dist/index.d.ts"`, dev deps for `typescript`, `bcrypt`, `@types/bcrypt`, `jsonwebtoken`, `@types/jsonwebtoken`
    - Create `src/` directory structure: `config.ts`, `auth/hash.ts`, `auth/jwt.ts`, `middleware.ts`, `index.ts`
    - _Requirements: 2.7_

  - [x] 2.2 Implement `config.ts`
    - Export `CoreConfig` interface and `getConfig()` that reads `JWT_SECRET` (required, exits if absent) and `BCRYPT_ROUNDS` (defaults to 10) from `process.env`
    - _Requirements: 2.3, 2.4_

  - [x] 2.3 Implement `auth/hash.ts`
    - Export `hashPassword(plaintext: string): Promise<string>` using bcrypt
    - Export `verifyPassword(plaintext: string, hash: string): Promise<boolean>` using bcrypt
    - _Requirements: 2.1, 2.2_

  - [x] 2.4 Implement `auth/jwt.ts`
    - Export `TokenPayload` interface with `sub: string`
    - Export `signToken(payload, secret, expiresIn?)` returning a signed JWT string
    - Export `verifyToken(token, secret)` returning decoded `TokenPayload`, throwing on invalid or expired tokens
    - _Requirements: 2.3, 2.4, 2.5_

  - [x] 2.5 Implement `middleware.ts` and `index.ts` barrel
    - Export `AuthenticatedRequest` interface extending Express `Request` with `user: TokenPayload`
    - Export `requireAuth(secret)` Express middleware factory that reads `Authorization: Bearer <token>`, calls `verifyToken`, attaches payload to `req.user`, returns 401 on failure
    - Re-export all public symbols from `index.ts`
    - _Requirements: 2.6_

  - [ ]* 2.6 Write property tests for hash utilities
    - **Property 1: Password hash round-trip** — for any plaintext, `verifyPassword(plaintext, await hashPassword(plaintext))` returns `true`
    - **Property 2: Wrong password does not verify** — for any two distinct strings A and B, `verifyPassword(A, await hashPassword(B))` returns `false`
    - **Validates: Requirements 2.1, 2.2**

  - [ ]* 2.7 Write property tests for JWT utilities
    - **Property 3: JWT sign/verify round-trip** — for any payload `{ sub }` and non-empty secret, `verifyToken(signToken(payload, secret), secret).sub` equals `payload.sub`
    - **Property 4: Tampered JWT is rejected** — for any valid JWT, mutating one character causes `verifyToken` to throw
    - **Property 5: Wrong secret is rejected** — a JWT signed with S1 causes `verifyToken` with S2 ≠ S1 to throw
    - **Validates: Requirements 2.3, 2.4, 2.5**

  - [ ]* 2.8 Write unit tests for `requireAuth` middleware
    - Test case: missing `Authorization` header → 401
    - Test case: malformed or expired JWT → 401
    - Test case: valid JWT → `req.user` populated, `next()` called
    - _Requirements: 2.6_

- [x] 3. Checkpoint — core library complete
  - Run `npm run build -w packages/core` and confirm it compiles without errors
  - Run core unit and property tests; all must pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement AfterMail server
  - [x] 4.1 Set up AfterMail server package scaffolding
    - Add `package.json` with dep on `@afternet/core`, `express`, `socket.io`, `better-sqlite3`, `dotenv`, `concurrently`, `nodemon`; dev deps `typescript`, `@types/*`
    - Add `tsconfig.json` targeting `dist/` with `"moduleResolution": "node"`, `"strict": true`
    - _Requirements: 3.10, 3.12_

  - [x] 4.2 Implement database module for AfterMail
    - Create `src/db/index.ts` that opens `data/aftermail.db` with WAL mode via `better-sqlite3`
    - Create `src/db/migrations.ts` with `CREATE TABLE IF NOT EXISTS users` and `messages` DDL, plus the conversation index, executed at startup
    - _Requirements: 3.1, 3.13, 8.1, 8.4_

  - [x] 4.3 Implement auth routes for AfterMail
    - Create `src/routes/auth.ts` with `POST /api/register` (hash + insert, 409 on duplicate) and `POST /api/login` (verify + signToken, 401 on mismatch)
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 4.4 Implement protected REST routes for AfterMail
    - Create `src/routes/users.ts` with `GET /api/users` guarded by `requireAuth`; returns `{ users: string[] }`
    - Create `src/routes/messages.ts` with `GET /api/messages/:peer` guarded by `requireAuth`; returns messages between `req.user.sub` and `:peer` ordered by `created_at` ascending
    - _Requirements: 3.5, 3.6, 3.9_

  - [x] 4.5 Implement Socket.IO server for AfterMail
    - Create `src/socket/index.ts` that attaches Socket.IO to the Express HTTP server
    - On connection, call `verifyToken` on `socket.handshake.auth.token`; disconnect with `"unauthorized"` if it throws; store decoded `sub` on `socket.data.username`
    - Maintain an in-memory `Map<string, Set<Socket>>` for the active socket registry
    - On `send-message` event, persist to SQLite and emit `private-message` to all sockets for the recipient username
    - _Requirements: 3.7, 3.8_

  - [x] 4.6 Implement AfterMail server entry point
    - Create `src/server.ts` that loads `.env`, calls `getConfig()` (exits if `JWT_SECRET` absent), opens the database, runs migrations, registers all routes, attaches Socket.IO, serves `../../client/dist` as static assets, binds to `0.0.0.0:AFTERMAIL_PORT`
    - _Requirements: 3.10, 3.11, 3.12_

- [x] 5. Checkpoint — AfterMail server complete
  - Run `npm run build -w packages/aftermail/server` without TypeScript errors
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement AfterMail client
  - [x] 6.1 Set up AfterMail client package scaffolding
    - Add `package.json` with deps `react`, `react-dom`, `socket.io-client`; dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`
    - Add `tsconfig.json` with JSX support (`"jsx": "react-jsx"`)
    - Add `vite.config.ts` with the React plugin and a dev-mode proxy forwarding `/api` and `/socket.io` to `http://localhost:3001`
    - Add `index.html` referencing `src/main.tsx`
    - _Requirements: 4.8, 4.9_

  - [x] 6.2 Implement API and Socket.IO service layer for AfterMail client
    - Create `src/services/api.ts` with a fetch wrapper that uses relative URLs and injects `Authorization: Bearer <token>` from `localStorage`
    - Create `src/services/socket.ts` as a Socket.IO client singleton initialized with `io({ auth: { token } })` using a relative URL
    - _Requirements: 4.8_

  - [x] 6.3 Implement Login page for AfterMail client
    - Create `src/pages/Login.tsx` with register and login tabs
    - On successful login, store JWT in `localStorage` under key `aftermail_token` and navigate to `<Chat />`
    - Display API error messages from the server
    - _Requirements: 4.1, 4.2_

  - [x] 6.4 Implement Chat page and components for AfterMail client
    - Create `src/components/UserList.tsx` that fetches `/api/users` and renders the user list; clicking a user sets `selectedPeer`
    - Create `src/components/MessagePanel.tsx` that fetches message history for `selectedPeer` and renders the conversation; provides a message input that sends via Socket.IO
    - Create `src/pages/Chat.tsx` composing `UserList` and `MessagePanel`
    - _Requirements: 4.4, 4.5, 4.6_

  - [x] 6.5 Implement App.tsx auth guard and real-time event handling for AfterMail client
    - Create `src/App.tsx` that reads `aftermail_token` from `localStorage`, decodes it client-side, checks `exp`, and renders `<Login />` if absent or expired, otherwise `<Chat />`
    - Wire the `private-message` Socket.IO event in `MessagePanel` to append new messages when `from === selectedPeer`
    - Apply dark-themed responsive CSS (inline styles or a bundled CSS file — no external CDN)
    - _Requirements: 4.3, 4.7, 4.9, 4.10_

- [x] 7. Checkpoint — AfterMail end-to-end wired
  - Run `npm run build -w packages/aftermail/client`; confirm Vite output lands in `packages/aftermail/client/dist`
  - Confirm `packages/aftermail/server/src/server.ts` serves that `dist` directory via `express.static`
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement AfterDrive server
  - [x] 8.1 Set up AfterDrive server package scaffolding
    - Add `package.json` with dep on `@afternet/core`, `express`, `better-sqlite3`, `multer`, `uuid`, `dotenv`; dev deps `typescript`, `@types/*`
    - Add `tsconfig.json` with `"outDir": "dist"`, `"strict": true`
    - _Requirements: 5.11, 5.13_

  - [x] 8.2 Implement database module for AfterDrive
    - Create `src/db/index.ts` opening `data/afterdrive.db` with WAL mode
    - Create `src/db/migrations.ts` with `CREATE TABLE IF NOT EXISTS users` and `files` DDL, executed at startup
    - _Requirements: 5.6, 5.14, 8.2, 8.5_

  - [x] 8.3 Implement multer storage middleware for AfterDrive
    - Create `src/storage/multer.ts` with `multer.diskStorage` writing to `uploads/` using `uuidv4()` as the filename
    - Set `limits.fileSize` from `MAX_FILE_SIZE` env var (default 50 MB)
    - _Requirements: 5.6, 5.7, 7.5_

  - [x] 8.4 Implement auth routes for AfterDrive
    - Create `src/routes/auth.ts` with `POST /api/register` and `POST /api/login`, mirroring the AfterMail auth route pattern
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 8.5 Implement file routes for AfterDrive
    - Create `src/routes/files.ts` with:
      - `POST /api/files` (requireAuth + upload middleware): saves file, inserts metadata row, returns `{ file: FileMetadata }`
      - `GET /api/files` (requireAuth): returns `{ files: FileMetadata[] }`
      - `GET /api/files/:id` (requireAuth): streams file from disk with `Content-Disposition: attachment; filename="<original_name>"`, 404 if not found
    - _Requirements: 5.5, 5.6, 5.7, 5.8, 5.9, 5.10_

  - [ ]* 8.6 Write property test for UUID disk names
    - **Property 6: Uploaded files receive UUID disk names** — for any accepted upload, the `disk_name` in the database is a valid UUID v4 and differs from `original_name`
    - **Validates: Requirements 5.6, 7.5**

  - [x] 8.7 Implement AfterDrive server entry point
    - Create `src/server.ts` that loads `.env`, calls `getConfig()` (exits on missing `JWT_SECRET`), opens the database, runs migrations, registers auth and file routes, serves `../../client/dist` as static assets, binds to `0.0.0.0:AFTERDRIVE_PORT`
    - _Requirements: 5.11, 5.12, 5.13_

- [x] 9. Checkpoint — AfterDrive server complete
  - Run `npm run build -w packages/afterdrive/server` without TypeScript errors
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Implement AfterDrive client
  - [x] 10.1 Set up AfterDrive client package scaffolding
    - Add `package.json` with deps `react`, `react-dom`; dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`
    - Add `tsconfig.json` with JSX support
    - Add `vite.config.ts` with dev-mode proxy forwarding `/api` to `http://localhost:3002`
    - Add `index.html` referencing `src/main.tsx`
    - _Requirements: 6.8, 6.9_

  - [x] 10.2 Implement API service layer for AfterDrive client
    - Create `src/services/api.ts` with a fetch wrapper using relative URLs and injecting `Authorization: Bearer <token>` from `localStorage`
    - _Requirements: 6.8_

  - [x] 10.3 Implement Login page for AfterDrive client
    - Create `src/pages/Login.tsx` with register and login tabs
    - On successful login, store JWT in `localStorage` under key `afterdrive_token` and navigate to `<Drive />`
    - _Requirements: 6.1, 6.2_

  - [x] 10.4 Implement Drive page and components for AfterDrive client
    - Create `src/components/FileList.tsx` displaying a table of all shared files with columns for original filename, uploader, size, and timestamp; each row has a download button that calls `GET /api/files/:id` and triggers a browser download via a temporary `<a>` element
    - Create `src/components/UploadPanel.tsx` with a file input and submit button that posts `multipart/form-data` to `POST /api/files`; shows success or error message after submission; on success, signals the parent to refresh the file list
    - Create `src/pages/Drive.tsx` composing `FileList` and `UploadPanel`
    - _Requirements: 6.4, 6.5, 6.6, 6.7_

  - [x] 10.5 Implement App.tsx auth guard for AfterDrive client
    - Create `src/App.tsx` that reads `afterdrive_token` from `localStorage`, decodes it client-side, checks `exp`, and renders `<Login />` or `<Drive />` accordingly
    - Apply dark-themed responsive CSS with no external CDN references
    - _Requirements: 6.3, 6.9, 6.10_

- [x] 11. Checkpoint — AfterDrive end-to-end wired
  - Run `npm run build -w packages/afterdrive/client`; confirm output lands in `packages/afterdrive/client/dist`
  - Confirm `packages/afterdrive/server/src/server.ts` serves that `dist` directory
  - Ensure all tests pass, ask the user if questions arise.

- [~] 12. Wire root-level integration scripts
  - Update root `package.json` `scripts` to:
    - `"dev": "concurrently \"npm run dev -w packages/aftermail/server\" \"npm run dev -w packages/afterdrive/server\""` (clients are served by their respective servers)
    - `"build": "npm run build -w packages/core && npm run build -w packages/aftermail/server && npm run build -w packages/aftermail/client && npm run build -w packages/afterdrive/server && npm run build -w packages/afterdrive/client"`
    - `"start": "concurrently \"npm start -w packages/aftermail/server\" \"npm start -w packages/afterdrive/server\""`
  - Add `concurrently` as a root dev dependency
  - Confirm both servers bind to `0.0.0.0` (not `127.0.0.1`) in their `server.ts` entry points
  - Confirm Vite `vite.config.ts` in both clients uses relative URLs with proxy config for dev mode only
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 4.8, 6.8_

- [ ] 13. Final verification and documentation
  - [~] 13.1 Run all core tests and confirm they pass
    - Execute `npm test -w packages/core`; all property and unit tests must pass
    - _Requirements: 2.8_

  - [ ]* 13.2 Execute offline compliance check
    - Grep compiled client bundles in `packages/aftermail/client/dist` and `packages/afterdrive/client/dist` for external URL patterns (`http`, `cdn`, `googleapis`, `gstatic`, `cloudflare`); confirm zero matches
    - _Requirements: 7.6, 4.9, 6.9_

  - [~] 13.3 Write root `README.md`
    - Document prerequisites (Node.js version, npm version)
    - Document setup steps: `npm install`, copy `.env.example` to `.env`, set `JWT_SECRET`
    - Document how to run in dev mode (`npm run dev`) and production mode (`npm run build && npm start`)
    - Document the URLs for AfterMail (port 3001) and AfterDrive (port 3002)
    - _Requirements: 1.2, 1.5, 7.1_

- [~] 14. Final checkpoint — project complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints validate that the previous phase compiled and passes tests before proceeding
- Property tests validate universal correctness properties defined in the design; unit tests validate specific examples and edge cases
- The `data/` and `uploads/` directories must exist at runtime but are excluded from version control; servers should create them if absent

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4"] },
    { "id": 3, "tasks": ["2.5"] },
    { "id": 4, "tasks": ["2.6", "2.7", "2.8"] },
    { "id": 5, "tasks": ["3"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2"] },
    { "id": 8, "tasks": ["4.3", "4.4", "4.5"] },
    { "id": 9, "tasks": ["4.6"] },
    { "id": 10, "tasks": ["5"] },
    { "id": 11, "tasks": ["6.1"] },
    { "id": 12, "tasks": ["6.2", "6.3"] },
    { "id": 13, "tasks": ["6.4"] },
    { "id": 14, "tasks": ["6.5"] },
    { "id": 15, "tasks": ["7"] },
    { "id": 16, "tasks": ["8.1"] },
    { "id": 17, "tasks": ["8.2", "8.3", "8.4"] },
    { "id": 18, "tasks": ["8.5"] },
    { "id": 19, "tasks": ["8.6"] },
    { "id": 20, "tasks": ["8.7"] },
    { "id": 21, "tasks": ["9"] },
    { "id": 22, "tasks": ["10.1"] },
    { "id": 23, "tasks": ["10.2", "10.3"] },
    { "id": 24, "tasks": ["10.4"] },
    { "id": 25, "tasks": ["10.5"] },
    { "id": 26, "tasks": ["11"] },
    { "id": 27, "tasks": ["12"] },
    { "id": 28, "tasks": ["13.1", "13.2", "13.3"] },
    { "id": 29, "tasks": ["14"] }
  ]
}
```
