# ConnectHub — Server (Backend)

Node.js + Express backend for the ConnectHub real-time collaboration app. Handles authentication, REST APIs, MongoDB persistence, file uploads, and all Socket.io real-time events (WebRTC signaling, chat, whiteboard sync).

---

## Table of Contents

- [Backend Architecture](#backend-architecture)
- [API Explanation](#api-explanation)
- [Authentication Flow](#authentication-flow)
- [Database Models](#database-models)
- [Socket.io Events](#socketio-events)
- [File Upload Flow](#file-upload-flow)
- [Environment Variables](#environment-variables)
- [Running the Server](#running-the-server)
- [Deployment to Render](#deployment-to-render)
- [Troubleshooting](#troubleshooting)

---

## Backend Architecture

```
server/
├── server.js              # Entry point: connects DB, starts HTTP server + Socket.io
├── app.js                  # Express app config: middleware, routes, security
├── config/
│   └── db.js                 # MongoDB connection logic
├── controllers/                # Business logic for each route group
│   ├── authController.js
│   ├── meetingController.js
│   └── fileController.js
├── routes/                       # Express route definitions (map URLs → controllers)
│   ├── authRoutes.js
│   ├── meetingRoutes.js
│   └── fileRoutes.js
├── models/                          # Mongoose schemas
│   ├── User.js
│   ├── Meeting.js
│   ├── Message.js
│   └── SharedFile.js
├── middleware/                         # Cross-cutting concerns
│   ├── auth.js                            # JWT verification (REST + Socket.io)
│   ├── validators.js                       # express-validator rule sets
│   ├── rateLimiter.js                        # Rate limiting configs
│   ├── upload.js                              # Multer file upload config
│   └── errorHandler.js                          # Centralized error handling
├── socket/
│   └── socketHandler.js                            # All Socket.io event listeners
└── uploads/                                           # Uploaded file storage (local disk)
```

**Design principle: separation of concerns.** Routes only map URLs to controller functions. Controllers only contain business logic (no Express-specific request parsing beyond `req.body`/`req.params`). Middleware handles cross-cutting concerns (auth, validation, errors) so controllers stay focused and readable — important for an internship project where a reviewer should be able to read any single file and understand its one job.

---

## API Explanation

All responses follow a consistent JSON shape:

```json
{
  "success": true,
  "message": "Human-readable message",
  "data": { /* response payload, if any */ }
}
```

Error responses:

```json
{
  "success": false,
  "message": "What went wrong",
  "errors": [ { "field": "email", "message": "Please provide a valid email address" } ]
}
```

### Auth

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` | Creates a user, returns `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` | Authenticates, returns `{ user, token }` |
| GET | `/api/auth/profile` | — (Bearer token) | Returns the current user |
| POST | `/api/auth/logout` | — (Bearer token) | Acknowledges logout (client deletes token) |

### Meeting

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/meeting/create` | `{ title? }` | Creates a meeting, generates a `roomId` |
| POST | `/api/meeting/join` | `{ roomId }` | Adds the current user as a participant |
| GET | `/api/meeting/recent/list` | — | Lists the user's 10 most recent meetings |
| GET | `/api/meeting/:roomId` | — | Returns full meeting details (host + participants populated) |

### Files

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/files/upload` | `multipart/form-data: { file, roomId }` | Uploads a file, returns its metadata |
| GET | `/api/files/:roomId` | — | Lists all files shared in a room |

All routes except `register` and `login` require an `Authorization: Bearer <token>` header.

---

## Authentication Flow

1. **Register/Login** — password is hashed with `bcryptjs` (10 salt rounds) before being stored; on login, the submitted password is compared against the hash with `bcrypt.compare`.
2. **JWT issuance** — on successful register/login, the server signs a JWT containing the user's MongoDB `_id`, using `JWT_SECRET` and an expiry (`JWT_EXPIRES_IN`, default 7 days).
3. **REST requests** — the client sends the JWT in the `Authorization: Bearer <token>` header. The `protect` middleware (`middleware/auth.js`) verifies it and attaches the corresponding user to `req.user`.
4. **Socket.io connections** — the client sends the JWT via `socket.handshake.auth.token` when connecting. An `io.use()` middleware in `socket/socketHandler.js` verifies it before allowing the connection, attaching the decoded user id to `socket.userId`.
5. **Logout** — since this app uses stateless JWTs, logout is primarily client-side (the token is deleted from `localStorage`). The `/api/auth/logout` endpoint exists for a consistent API and as a hook point for a future token-blacklist or refresh-token upgrade.

---

## Database Models

### User
| Field | Type | Notes |
|---|---|---|
| `name` | String | 2–50 chars |
| `email` | String | Unique, lowercase, validated format |
| `password` | String | Hashed, never returned in API responses |
| `avatar` | String | URL/path, optional |
| `createdAt` / `updatedAt` | Date | Auto-managed by Mongoose timestamps |

### Meeting
| Field | Type | Notes |
|---|---|---|
| `roomId` | String | Unique, short UUID-derived ID |
| `title` | String | Defaults to "Untitled Meeting" |
| `host` | ObjectId → User | |
| `participants` | Array of `{ user, joinedAt }` | |
| `isActive` | Boolean | |
| `endedAt` | Date | Nullable |

### Message
| Field | Type | Notes |
|---|---|---|
| `sender` | ObjectId → User | |
| `senderName` | String | Denormalized for fast rendering |
| `roomId` | String | Indexed |
| `message` | String | Max 2000 chars |
| `timestamp` | Date | |

### SharedFile
| Field | Type | Notes |
|---|---|---|
| `filename` | String | Disk filename (randomized) |
| `originalName` | String | Original upload name |
| `url` | String | Public path, e.g. `/uploads/xyz.png` |
| `mimeType` | String | |
| `size` | Number | Bytes |
| `uploader` / `uploaderName` | ObjectId / String | |
| `roomId` | String | Indexed |
| `uploadedAt` | Date | |

---

## Socket.io Events

All events are handled in `socket/socketHandler.js`. The server authenticates every socket connection via JWT before allowing any event.

| Event | Direction | Payload | Purpose |
|---|---|---|---|
| `join-room` | C → S | `{ roomId, userName }` | Join a room; triggers `room-participants` back and `user-connected` to others |
| `room-participants` | S → C | `[{ socketId, userId, userName }]` | List of existing participants sent to the new joiner |
| `user-connected` | S → C (room) | `{ socketId, userId, userName }` | Broadcast when someone joins |
| `user-disconnected` | S → C (room) | `{ socketId, userName }` | Broadcast when someone leaves/disconnects |
| `leave-room` | C → S | `{ roomId, userName }` | Explicit leave |
| `offer` | C → S → C | `{ to, offer }` | WebRTC SDP offer, relayed to a specific socket |
| `answer` | C → S → C | `{ to, answer }` | WebRTC SDP answer, relayed |
| `ice-candidate` | C → S → C | `{ to, candidate }` | WebRTC ICE candidate, relayed |
| `chat-message` | C → S → C (room) | `{ roomId, message, userName }` | Persisted to MongoDB, then broadcast |
| `typing` | C → S → C (room) | `{ roomId, userName, isTyping }` | Typing indicator |
| `screen-share-start` / `screen-share-stop` | C → S → C (room) | `{ roomId, userName }` | Screen share notifications |
| `draw` | C → S → C (room) | `{ roomId, data }` | Full whiteboard canvas JSON snapshot |
| `clear-board` | C → S → C (room) | `{ roomId }` | Clears everyone's whiteboard |
| `undo-board` / `redo-board` | C → S → C (room) | `{ roomId, data }` | Whiteboard undo/redo sync |
| `file-upload` | C → S → C (room) | `{ roomId, file, userName }` | Notifies the room a file was shared |

**Note on scale:** participant presence is tracked in an in-memory `Map` (not MongoDB), since it's ephemeral session state that only matters while sockets are connected — this is intentional and keeps the hot path fast. In a multi-instance/horizontally-scaled deployment, this in-memory map would need to move to Redis (via the `socket.io-redis` adapter) — noted in Future Improvements.

---

## File Upload Flow

1. Client sends `POST /api/files/upload` as `multipart/form-data` with fields `file` and `roomId`.
2. `middleware/upload.js` (Multer) validates the MIME type against an allow-list, enforces the `MAX_FILE_SIZE` limit, and saves the file to `server/uploads/` with a randomized filename (prevents path traversal and filename collisions).
3. `fileController.uploadFile` saves the file's metadata to MongoDB (`SharedFile` model) and returns it to the uploader.
3. The uploader's client then emits `file-upload` over the socket so everyone else in the room gets a live toast notification and the file appears in their `FilePanel` without needing to refresh.
4. Files are served statically via `app.use("/uploads", express.static(...))`, so the `url` field (`/uploads/<filename>`) can be used directly as an `<img src>` or download link.

---

## Environment Variables

See `server/.env.example` for the full list with descriptions. Required for the server to start:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://...
JWT_SECRET=...
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE=10485760
```

---

## Running the Server

```bash
cd server
npm install
npm run dev
```

**Expected output:**
```
✅ MongoDB Connected: cluster0-shard-00-00.xxxxx.mongodb.net
🚀 Server running in development mode on port 5000
```

Test the health check:

```bash
curl http://localhost:5000/api/health
```

**Expected output:**
```json
{"success":true,"message":"Server is healthy","timestamp":"2026-06-28T..."}
```

### Manually testing the auth API

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"password123"}'
```

**Expected output:** a JSON object with `success: true` and a `data.token` field.

---

## Deployment to Render

1. Push the repo to GitHub.
2. In Render, create a **New Web Service** from your repo.
3. Set:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add all variables from `.env.example` under **Environment** (use your real MongoDB Atlas URI, a strong JWT secret, and your deployed frontend's URL for `CLIENT_URL`).
5. Render auto-detects the port via the `PORT` env var — make sure it's set (Render typically assigns `10000` by default; the app reads `process.env.PORT` automatically either way).
6. Deploy, then verify with `GET https://<your-service>.onrender.com/api/health`.

A `render.yaml` blueprint is included for one-click Infrastructure-as-Code deployment if you prefer that workflow.

---

## Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `MongoDB connection error: ...` on startup | Wrong `MONGO_URI`, wrong password, or IP not whitelisted | Verify the connection string; in Atlas, allow your current IP (or `0.0.0.0/0` for testing) under Network Access |
| `Not authorized. No token provided.` | Missing/incorrect `Authorization` header | Ensure the client sends `Authorization: Bearer <token>` |
| `Authentication error: token missing` (socket) | Client connected the socket before obtaining a JWT | Ensure login completes and the token is in `localStorage` before connecting the socket |
| File upload fails with 400 | Disallowed MIME type or file too large | Check `middleware/upload.js`'s `ALLOWED_MIME_TYPES` list and `MAX_FILE_SIZE` |
| CORS error | `CLIENT_URL` doesn't match the requesting origin exactly | Update `CLIENT_URL` to match the frontend's exact origin (protocol + domain, no trailing slash) |
| `Too many requests` (429) | Rate limiter triggered | Expected protective behavior; wait for the rate-limit window to reset, or adjust limits in `middleware/rateLimiter.js` for local testing |
| Uploaded files disappear after redeploying on Render | Render's filesystem is ephemeral on redeploy/restart for free-tier services | For production, switch to a persistent object store (e.g. AWS S3, Cloudinary) — noted in root README's Future Improvements |
