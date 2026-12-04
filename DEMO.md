# AfterNet — Demo Script (3 minutes)

## Setup (before the demo)

1. Start both servers: `npm start` from the workspace root
2. Open two browsers (or browser + incognito window) on the demo device
3. Have a file ready to upload (e.g., a small PDF or image)
4. Optionally: open a second device on the same LAN

---

## 1. The Problem (30 seconds)

> "Every team depends on Slack, Drive, or email. The moment your Internet goes down —
> outage, disaster, event venue — all of that stops. You can't message your team.
> You can't share that briefing document. AfterNet solves that."

Show: a diagram or just describe the architecture verbally.

---

## 2. Architecture (20 seconds)

> "AfterNet is a monorepo with two independent applications — AfterMail and AfterDrive —
> both powered by a shared core library called @afternet/core.
> It runs on one server. Any device on the LAN accesses it through a browser.
> No installation on client devices. No Internet required."

Point to the architecture diagram in README.md.

---

## 3. AfterMail Demo (40 seconds)

**Browser A:**
- Open `http://localhost:3001`
- Register user "alice" with any password
- Note: the register and login forms are served by the Express server — no CDN

**Browser B (or incognito):**
- Open `http://localhost:3001`
- Register user "bob"

**Browser A:**
- Select "bob" from the user list
- Send a message: "AfterNet is online."

**Browser B:**
- The message appears in real time — no page refresh

> "Real-time private messaging over Socket.IO. Messages persist — if I restart the server,
> the history is still there."

---

## 4. AfterDrive Demo (40 seconds)

**Browser A:**
- Open `http://localhost:3002`
- Register user "alice" (separate database from AfterMail)
- Upload a file

**Browser B:**
- Open `http://localhost:3002`
- Register user "bob"
- See alice's file in the shared list
- Click Download — file arrives with the original filename

> "Authenticated download: the JWT travels in the Authorization header, never in a URL.
> The file is stored on disk under a UUID — no path traversal possible."

---

## 5. Offline Operation (20 seconds)

> "Now I'll disable the Internet connection on this machine."

Disable Wi-Fi or the Ethernet uplink (keep the LAN switch/router running).

- Both applications continue working
- Messaging still works
- File upload and download still work

> "AfterNet doesn't depend on the Internet — only on the local network."

---

## 6. @afternet/core (15 seconds)

> "The shared library handles bcrypt password hashing, JWT signing and verification,
> and the Express auth middleware. Neither AfterMail nor AfterDrive duplicate
> any of this logic — they import it from @afternet/core."

Show: `packages/core/src/index.ts` exports briefly.

---

## 7. How We Used Kiro (15 seconds)

> "We built AfterNet with Kiro. Steering files kept every session on-architecture.
> Specs defined requirements, design, and tasks. Sub-agents executed each task.
> Agent Hooks run quality and security checks automatically after each task completes.
> Property-based tests validated the Core auth utilities against universal properties."

Show: `.kiro/` directory structure briefly.

---

## End

> "AfterNet — local-first infrastructure for when the Internet isn't an option."
