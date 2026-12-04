# Requirements Document

## Introduction

AfterNet is a local communication and file-sharing infrastructure designed for fully offline LAN operation. The MVP consists of two independent applications — AfterMail (private messaging) and AfterDrive (file sharing) — built as an npm workspaces monorepo. Both applications share a common library (`@afternet/core`) for authentication utilities but operate independently with separate databases and no shared runtime state. The system must function without Internet access after initial dependency installation.

## Glossary

- **Monorepo**: A single repository containing multiple npm workspace packages managed with npm workspaces.
- **@afternet/core**: The shared TypeScript library package providing password hashing, JWT signing, and JWT verification utilities consumed by both AfterMail and AfterDrive.
- **AfterMail**: The real-time private messaging application running on port 3001.
- **AfterDrive**: The file-sharing application running on port 3002.
- **System**: The AfterNet monorepo as a whole.
- **Core**: The `@afternet/core` shared library package.
- **MailServer**: The AfterMail Express + Socket.IO backend server.
- **DriveServer**: The AfterDrive Express backend server.
- **MailClient**: The AfterMail Vite + React frontend served by MailServer.
- **DriveClient**: The AfterDrive Vite + React frontend served by DriveServer.
- **JWT**: JSON Web Token used as a stateless session credential.
- **LAN**: Local Area Network — the offline network environment AfterNet operates on.
- **SQLite**: The embedded, serverless relational database used by each application.
- **multer**: The Node.js middleware used by DriveServer for multipart file upload handling.
- **Socket.IO**: The library used by MailServer for real-time bidirectional communication.

---

## Requirements

### Requirement 1: Monorepo Foundation

**User Story:** As a developer, I want a single npm workspaces monorepo with a root-level dev command, so that both applications and the shared library can be developed and started from one place.

#### Acceptance Criteria

1. THE System SHALL define an npm workspaces configuration at the repository root that includes `packages/core`, `packages/aftermail`, and `packages/afterdrive` as workspace members.
2. WHEN `npm run dev` is executed at the repository root, THE System SHALL start MailServer and DriveServer concurrently in development mode.
3. WHEN `npm run dev --workspace=packages/aftermail` is executed, THE System SHALL start only MailServer in development mode.
4. WHEN `npm run dev --workspace=packages/afterdrive` is executed, THE System SHALL start only DriveServer in development mode.
5. THE System SHALL provide a root-level `npm start` command that starts both applications in production mode.
6. THE System SHALL store SQLite database files and uploaded files in directories outside the source tree (`data/` and `uploads/` at the repository root) and exclude those directories from version control.
7. THE System SHALL list `.env` files, `data/`, and `uploads/` in `.gitignore`.

---

### Requirement 2: AfterNet Core Library

**User Story:** As a developer, I want a shared `@afternet/core` library with auth utilities, so that both AfterMail and AfterDrive use identical, tested password hashing and JWT logic without duplicating code.

#### Acceptance Criteria

1. THE Core SHALL export a `hashPassword` function that accepts a plaintext password string and returns a bcrypt hash string.
2. THE Core SHALL export a `verifyPassword` function that accepts a plaintext password string and a bcrypt hash string and returns a boolean indicating whether the password matches the hash.
3. THE Core SHALL export a `signToken` function that accepts a payload object and a secret string and returns a signed JWT string.
4. THE Core SHALL export a `verifyToken` function that accepts a JWT string and a secret string and returns the decoded payload when the token is valid.
5. IF the JWT passed to `verifyToken` is invalid or expired, THEN THE Core SHALL throw an error.
6. THE Core SHALL export JWT authentication middleware for Express that reads the `Authorization` header, validates the JWT using `verifyToken`, and attaches the decoded payload to the request object.
7. THE Core SHALL compile to JavaScript without TypeScript errors.
8. THE Core SHALL have unit tests for `hashPassword`, `verifyPassword`, `signToken`, and `verifyToken`.

---

### Requirement 3: AfterMail Server

**User Story:** As a user, I want to register, log in, see other users, exchange private messages in real time, and have my message history persist across sessions, so that I can communicate with others on the LAN.

#### Acceptance Criteria

1. WHEN a registration request is received with a unique username and a password, THE MailServer SHALL hash the password using `@afternet/core`, store the user record in its SQLite database, and return a success response.
2. IF a registration request is received with a username that already exists in the database, THEN THE MailServer SHALL return an HTTP 409 response.
3. WHEN a login request is received with a valid username and matching password, THE MailServer SHALL sign a JWT using `@afternet/core` and return it to the client.
4. IF a login request is received with a username that does not exist or a password that does not match, THEN THE MailServer SHALL return an HTTP 401 response.
5. WHILE a request targets a protected REST route, THE MailServer SHALL validate the JWT using the middleware from `@afternet/core` and reject requests with a missing or invalid token with an HTTP 401 response.
6. WHEN a request with a valid JWT is received on the user-list endpoint, THE MailServer SHALL return a list of all registered usernames.
7. WHEN a Socket.IO client connects, THE MailServer SHALL require a valid JWT in the handshake `auth` object and reject connections with a missing or invalid token.
8. WHEN a Socket.IO client sends a private message to a recipient username, THE MailServer SHALL persist the message in the SQLite database and emit the message in real time to any connected Socket.IO clients authenticated as the recipient.
9. WHEN a request with a valid JWT is received on the message-history endpoint for a given conversation, THE MailServer SHALL return all persisted messages between the requesting user and the specified other user, ordered by timestamp ascending.
10. THE MailServer SHALL bind to `0.0.0.0` and default to port 3001, overridable via the `AFTERMAIL_PORT` environment variable.
11. THE MailServer SHALL serve the compiled MailClient static assets.
12. THE MailServer SHALL load the JWT secret from an environment variable and SHALL NOT hardcode it in source files.
13. THE MailServer SHALL use SQLite in WAL mode for its database.

---

### Requirement 4: AfterMail Web Interface

**User Story:** As a user, I want a responsive, dark, professional web interface for AfterMail, so that I can register, log in, see users, and chat without needing any external resources.

#### Acceptance Criteria

1. THE MailClient SHALL provide a registration form that sends user credentials to MailServer and displays a success or error message based on the response.
2. THE MailClient SHALL provide a login form that sends credentials to MailServer, stores the returned JWT in browser local storage, and navigates to the main view on success.
3. WHEN the JWT stored in local storage is absent or expired, THE MailClient SHALL redirect the user to the login form.
4. WHILE a user is logged in, THE MailClient SHALL display a list of all registered users fetched from MailServer.
5. WHEN a user selects another user from the list, THE MailClient SHALL display the message history for that conversation loaded from MailServer.
6. WHEN a user submits a new message, THE MailClient SHALL send it via Socket.IO and display the sent message in the conversation view.
7. WHEN a new private message is received over Socket.IO, THE MailClient SHALL display it in the active conversation view without requiring a page reload.
8. THE MailClient SHALL use only relative URLs for all API and Socket.IO connections, with no hardcoded `localhost` or IP addresses.
9. THE MailClient SHALL reference no external CDN resources, fonts, or scripts, so that it operates fully offline after the Vite build.
10. THE MailClient SHALL apply a responsive, dark-themed visual style on all viewport sizes.

---

### Requirement 5: AfterDrive Server

**User Story:** As a user, I want to upload files to the LAN and download files shared by others, so that I can share content without Internet access.

#### Acceptance Criteria

1. WHEN a registration request is received with a unique username and a password, THE DriveServer SHALL hash the password using `@afternet/core`, store the user record in its SQLite database, and return a success response.
2. IF a registration request is received with a username that already exists in the database, THEN THE DriveServer SHALL return an HTTP 409 response.
3. WHEN a login request is received with a valid username and matching password, THE DriveServer SHALL sign a JWT using `@afternet/core` and return it to the client.
4. IF a login request is received with a username that does not exist or a password that does not match, THEN THE DriveServer SHALL return an HTTP 401 response.
5. WHILE a request targets a protected REST route, THE DriveServer SHALL validate the JWT using the middleware from `@afternet/core` and reject requests with a missing or invalid token with an HTTP 401 response.
6. WHEN a file upload request with a valid JWT is received, THE DriveServer SHALL accept the file via multer, store it on disk under a server-generated UUID filename, persist the original filename, uploader username, UUID filename, file size, and upload timestamp as metadata in its SQLite database, and return a success response.
7. IF a file upload request exceeds 50 MB or the size limit set via the environment variable, THEN THE DriveServer SHALL reject the request with an HTTP 413 response.
8. WHEN a request with a valid JWT is received on the file-list endpoint, THE DriveServer SHALL return metadata for all uploaded files including original filename, uploader username, file size, and upload timestamp.
9. WHEN a file download request with a valid JWT is received for an existing file identifier, THE DriveServer SHALL stream the file from disk to the client with the original filename as the `Content-Disposition` header.
10. IF a file download request references a file identifier that does not exist in the database, THEN THE DriveServer SHALL return an HTTP 404 response.
11. THE DriveServer SHALL bind to `0.0.0.0` and default to port 3002, overridable via the `AFTERDRIVE_PORT` environment variable.
12. THE DriveServer SHALL serve the compiled DriveClient static assets.
13. THE DriveServer SHALL load the JWT secret from an environment variable and SHALL NOT hardcode it in source files.
14. THE DriveServer SHALL use SQLite in WAL mode for its database.

---

### Requirement 6: AfterDrive Web Interface

**User Story:** As a user, I want a responsive, dark, professional web interface for AfterDrive, so that I can register, log in, upload files, and download shared files without needing any external resources.

#### Acceptance Criteria

1. THE DriveClient SHALL provide a registration form that sends user credentials to DriveServer and displays a success or error message based on the response.
2. THE DriveClient SHALL provide a login form that sends credentials to DriveServer, stores the returned JWT in browser local storage, and navigates to the main view on success.
3. WHEN the JWT stored in local storage is absent or expired, THE DriveClient SHALL redirect the user to the login form.
4. WHILE a user is logged in, THE DriveClient SHALL display the list of all shared files fetched from DriveServer, showing original filename, uploader username, file size, and upload timestamp for each entry.
5. WHEN a user selects a file from the list and initiates a download, THE DriveClient SHALL request the file from DriveServer and trigger a browser download with the original filename.
6. THE DriveClient SHALL provide a file upload control that allows a user to select a file and submit it to DriveServer, and SHALL display a success or error message based on the response.
7. WHEN a file upload completes successfully, THE DriveClient SHALL refresh the file list to include the newly uploaded file.
8. THE DriveClient SHALL use only relative URLs for all API connections, with no hardcoded `localhost` or IP addresses.
9. THE DriveClient SHALL reference no external CDN resources, fonts, or scripts, so that it operates fully offline after the Vite build.
10. THE DriveClient SHALL apply a responsive, dark-themed visual style on all viewport sizes.

---

### Requirement 7: Offline and Security Constraints

**User Story:** As an organizer, I want AfterNet to work entirely offline on a LAN and handle credentials securely, so that the system is reliable at the event and does not expose user data.

#### Acceptance Criteria

1. THE System SHALL operate with full functionality when the host machine has no Internet connectivity, provided npm dependencies have been installed.
2. THE System SHALL NOT store plaintext passwords in any database or log.
3. THE MailServer SHALL NOT store the JWT secret in source files or committed configuration files.
4. THE DriveServer SHALL NOT store the JWT secret in source files or committed configuration files.
5. WHEN AfterDrive stores an uploaded file on disk, THE DriveServer SHALL use a server-generated UUID as the filename and store the original filename only as database metadata.
6. THE System SHALL NOT include CDN references, remote font sources, or external API calls in any compiled frontend bundle.

---

### Requirement 8: Data Persistence

**User Story:** As a user, I want my messages and uploaded files to survive server restarts, so that no data is lost between sessions.

#### Acceptance Criteria

1. WHEN MailServer restarts, THE MailServer SHALL load all previously persisted messages from its SQLite database and serve them on the message-history endpoint.
2. WHEN DriveServer restarts, THE DriveServer SHALL load all previously persisted file metadata from its SQLite database and serve it on the file-list endpoint.
3. WHEN DriveServer restarts, THE DriveServer SHALL continue to serve previously uploaded files from disk on download requests.
4. THE MailServer SHALL initialize its SQLite database schema on startup if the database file does not yet exist.
5. THE DriveServer SHALL initialize its SQLite database schema on startup if the database file does not yet exist.
