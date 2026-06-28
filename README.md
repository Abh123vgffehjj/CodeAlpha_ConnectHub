# ConnectHub — Real-Time Communication & Collaboration Web App

A full-stack, production-ready video conferencing and collaboration platform — similar in spirit to Zoom or Google Meet — built as a Software Engineering Internship project. It supports multi-user video calls, real-time chat, screen sharing, a collaborative whiteboard, and file sharing, all backed by a secure authentication system.

> Built to demonstrate practical, modern full-stack development (React + Node.js + Socket.io + WebRTC + MongoDB) rather than over-engineered enterprise patterns — clean enough to explain line-by-line in a technical interview.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [Installation](#installation)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [Running the App](#running-the-app)
- [Deployment Guide](#deployment-guide)
- [API Overview](#api-overview)
- [Socket.io Events](#socketio-events)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)
- [Credits](#credits)

---

## Features

| Category | Features |
|---|---|
| **Authentication** | Register, login, JWT auth, bcrypt password hashing, protected routes, logout |
| **Dashboard** | Create meeting, join via Room ID, view profile, view recent meetings |
| **Video Conferencing** | Multi-user WebRTC mesh video calls, camera/mic toggle, responsive video grid, participant names |
| **Screen Sharing** | Share screen/tab, stop sharing, broadcast to all participants |
| **Real-Time Chat** | Instant messaging, typing indicators, timestamps, auto-scroll, join/leave notifications |
| **File Sharing** | Upload, download, image preview, PDF support, broadcast to room |
| **Whiteboard** | Pencil, rectangle, circle, line, text, eraser, undo/redo, clear board — synced live via Socket.io |
| **Notifications** | Toasts for join/leave, screen share start/stop, file uploads |
| **Security** | JWT, Helmet, CORS, rate limiting, input validation, sanitization, secure uploads |
| **UI/UX** | Responsive design, dark/light mode, loading states, toast notifications |

---

## Tech Stack

**Frontend:** React (Vite), Tailwind CSS, React Router, Axios, Socket.io Client, WebRTC, Fabric.js

**Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, Socket.io, JWT, bcryptjs, Multer, Helmet, express-validator, express-rate-limit

---

## Architecture

### High-level system diagram

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│         CLIENT (React)       │         │        SERVER (Node.js)      │
│                              │         │                              │
│  ┌────────────────────────┐  │  HTTPS  │  ┌────────────────────────┐  │
│  │ Pages (Login/Dashboard/ │ │◄───────►│  │ Express REST API        │  │
│  │ MeetingRoom/Profile)    │ │  (REST) │  │ /api/auth /meeting/files│  │
│  └────────────────────────┘  │         │  └────────────────────────┘  │
│             │                │         │             │                │
│  ┌────────────────────────┐  │ WebSocket│  ┌────────────────────────┐  │
│  │ Socket.io Client         │ │◄───────►│  │ Socket.io Server         │  │
│  │ (signaling, chat, board) │ │         │  │ (signaling relay, chat,  │  │
│  └────────────────────────┘  │         │  │  whiteboard sync)        │  │
│             │                │         │  └────────────────────────┘  │
│  ┌────────────────────────┐  │         │             │                │
│  │ WebRTC Peer Connections │ │  Direct │  ┌────────────────────────┐  │
│  │ (MESH topology)         │◄┼─────────┼─►│ MongoDB Atlas            │  │
│  │ Browser ↔ Browser        │ │ P2P     │  │ (Users, Meetings,         │  │
│  │ media (audio/video)      │ │ Media   │  │  Messages, SharedFiles)  │  │
│  └────────────────────────┘  │         │  └────────────────────────┘  │
└─────────────────────────────┘         └──────────────────────────────┘
```

### Why a mesh WebRTC topology?

Every participant opens a **direct peer-to-peer connection** to every other participant. The server (via Socket.io) only relays signaling messages (SDP offers/answers, ICE candidates) — it never touches the actual audio/video data. This keeps the architecture simple and is a great fit for small-to-medium meetings (roughly up to 6–8 participants). For large-scale production deployments, the next architectural step would be introducing an **SFU (Selective Forwarding Unit)** such as `mediasoup` or `LiveKit`, where each participant uploads one stream to a media server that fans it out — but that is intentionally out of scope here to keep the project explainable and internship-appropriate.

### Request/data flow examples

**Joining a meeting:**
1. Client calls `POST /api/meeting/join` (REST) to register membership in MongoDB.
2. Client requests camera/mic access (`getUserMedia`).
3. Client connects a Socket.io connection (authenticated via JWT in the handshake).
4. Client emits `join-room`; server replies with the list of existing participants.
5. Client creates an `RTCPeerConnection` per existing participant and exchanges offers/answers via the server.

**Sending a chat message:**
1. Client emits `chat-message` over the socket.
2. Server persists it to MongoDB (`Message` collection) and broadcasts it to everyone in the room.

**Sharing a file:**
1. Client uploads via `POST /api/files/upload` (REST, multipart/form-data).
2. Server stores the file on disk and saves metadata to MongoDB.
3. Client emits `file-upload` over the socket so everyone in the room gets a live notification.

---

## Folder Structure

```
project/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/        # Reusable UI components (VideoGrid, ChatPanel, Whiteboard, etc.)
│   │   ├── pages/              # Route-level pages (Login, Dashboard, MeetingRoom, etc.)
│   │   ├── hooks/               # Custom hooks (useWebRTC, useChat, useWhiteboard)
│   │   ├── context/             # React Context providers (Auth, Theme)
│   │   ├── services/            # API/socket service wrappers (axios, socket.io-client)
│   │   └── utils/                # Helper functions
│   └── README.md               # Frontend-specific documentation
│
├── server/                     # Node.js + Express backend
│   ├── controllers/             # Route handler logic (auth, meeting, files)
│   ├── routes/                   # Express route definitions
│   ├── models/                    # Mongoose schemas (User, Meeting, Message, SharedFile)
│   ├── middleware/                 # Auth, validation, rate limiting, error handling, uploads
│   ├── socket/                      # Socket.io event handlers (signaling, chat, whiteboard)
│   ├── config/                       # Database connection config
│   ├── uploads/                       # Uploaded files storage (gitignored content)
│   └── README.md                      # Backend-specific documentation
│
├── package.json                 # Root convenience scripts
└── README.md                     # This file
```

---

## Installation

### Prerequisites

| Requirement | Version |
|---|---|
| Node.js | v18 or higher |
| npm | v9 or higher |
| MongoDB Atlas account | Free tier is sufficient |
| Git | Any recent version |

Check your versions:

```bash
node -v
npm -v
```

---

## Local Setup

### 1. Clone / extract the project

```bash
cd rtc-collab-app
```

### 2. Install dependencies for both client and server

From the project root:

```bash
npm run install:all
```

Or manually:

```bash
cd server && npm install
cd ../client && npm install
```

**Expected output:** `added XXX packages` with no error lines, for both folders.

### 3. Set up environment variables

See [Environment Variables](#environment-variables) below — copy each `.env.example` to `.env` and fill in real values.

### 4. Set up MongoDB Atlas

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free account/cluster.
2. Under **Database Access**, create a database user with a username and password.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for development access from anywhere — not recommended for production).
4. Click **Connect** → **Drivers** → copy the connection string.
5. Paste it into `server/.env` as `MONGO_URI`, replacing `<username>`, `<password>`, and the database name.

---

## Environment Variables

### Server (`server/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the Express server runs on | `5000` |
| `NODE_ENV` | Environment mode | `development` or `production` |
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.../rtc-collab` |
| `JWT_SECRET` | Secret used to sign JWTs | A long random string |
| `JWT_EXPIRES_IN` | Token expiry duration | `7d` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated | `http://localhost:5173` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `10485760` (10MB) |

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Client (`client/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Backend Socket.io base URL | `http://localhost:5000` |

> **Note:** Vite only exposes environment variables prefixed with `VITE_` to the browser.

---

## Running the App

### Run the backend

```bash
cd server
npm run dev
```

**Expected output:**
```
✅ MongoDB Connected: cluster0-shard-00-00.xxxxx.mongodb.net
🚀 Server running in development mode on port 5000
```

### Run the frontend

In a separate terminal:

```bash
cd client
npm run dev
```

**Expected output:**
```
VITE vX.X.X  ready in XXX ms
➜  Local:   http://localhost:5173/
```

Open `http://localhost:5173` in your browser. Register an account, create a meeting, and open the Room ID in a second browser tab/window (or incognito) to test multi-user video calling locally.

### Common errors & fixes

| Error | Cause | Fix |
|---|---|---|
| `MongoDB connection error` | Wrong URI, IP not whitelisted, or wrong password | Double-check `MONGO_URI`, whitelist your IP in Atlas Network Access |
| `CORS error` in browser console | `CLIENT_URL` in server `.env` doesn't match frontend origin | Set `CLIENT_URL=http://localhost:5173` exactly |
| Camera/mic not working | Browser permissions denied, or using `http://` on a non-localhost domain | Allow permissions; WebRTC media requires HTTPS or `localhost` |
| `Authentication error: token missing` in server logs | Socket connected before login | This is normal if testing without logging in first — log in, then the issue resolves |
| Port `5000` already in use | Another process using the port | Change `PORT` in `server/.env` or stop the conflicting process |

---

## Deployment Guide

This project is designed to deploy as:
- **Frontend** → [Vercel](https://vercel.com)
- **Backend** → [Render](https://render.com)
- **Database** → [MongoDB Atlas](https://www.mongodb.com/atlas) (already set up above)

### Deploying the Backend to Render

1. Push your code to a GitHub repository.
2. Go to [render.com](https://render.com) → **New** → **Web Service**.
3. Connect your GitHub repo.
4. Configure:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free (or paid for always-on)
5. Add environment variables under **Environment** (same keys as `server/.env.example`), using your **production** `CLIENT_URL` (your Vercel URL, added after step below) and Atlas `MONGO_URI`.
6. Click **Create Web Service** and wait for the build to finish.
7. Note your backend's public URL, e.g. `https://rtc-collab-server.onrender.com`.

A `render.yaml` is included in `server/` for Render's Infrastructure-as-Code (Blueprint) deployment, if preferred.

### Deploying the Frontend to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variables:
   - `VITE_API_URL` = `https://rtc-collab-server.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://rtc-collab-server.onrender.com`
4. Click **Deploy**.
5. Once deployed, copy your Vercel URL (e.g. `https://connecthub.vercel.app`).

### Final step: connect the two

Go back to your Render service → Environment → update `CLIENT_URL` to your Vercel URL (e.g. `https://connecthub.vercel.app`) → save (this triggers a redeploy).

### Verifying the deployment

1. Visit your Vercel URL.
2. Register a new account.
3. Create a meeting and open the Room ID link in a second device/browser.
4. Confirm video, chat, whiteboard, and file sharing all work across both.

### Common deployment errors & fixes

| Error | Cause | Fix |
|---|---|---|
| Frontend loads but API calls fail (Network Error) | `VITE_API_URL` points to wrong/old backend URL | Verify env var in Vercel project settings, redeploy |
| CORS error in production | `CLIENT_URL` on Render doesn't match the Vercel domain exactly (no trailing slash, correct https) | Update `CLIENT_URL` on Render, redeploy |
| Socket.io fails to connect (`websocket error`) | Render free tier spins down on inactivity | First request may be slow (cold start) — this is expected on the free tier |
| 404 on page refresh on Vercel (e.g. `/dashboard`) | SPA routing not configured | `vercel.json` rewrite rule (included) fixes this — ensure it's deployed |

---

## API Overview

Base URL: `{VITE_API_URL}` (e.g. `http://localhost:5000/api`)

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Create a new account |
| POST | `/auth/login` | No | Authenticate and receive a JWT |
| GET | `/auth/profile` | Yes | Get the current user's profile |
| POST | `/auth/logout` | Yes | Logout (client deletes token) |
| POST | `/meeting/create` | Yes | Create a new meeting room |
| POST | `/meeting/join` | Yes | Join a meeting by Room ID |
| GET | `/meeting/recent/list` | Yes | Get the user's recent meetings |
| GET | `/meeting/:roomId` | Yes | Get details of a specific meeting |
| POST | `/files/upload` | Yes | Upload and share a file (multipart/form-data) |
| GET | `/files/:roomId` | Yes | List files shared in a room |

See `server/README.md` for full request/response examples.

---

## Socket.io Events

| Event | Direction | Purpose |
|---|---|---|
| `join-room` | Client → Server | Join a meeting room |
| `room-participants` | Server → Client | List of existing participants (sent to the new joiner) |
| `user-connected` | Server → Clients | A new participant joined |
| `user-disconnected` | Server → Clients | A participant left/disconnected |
| `leave-room` | Client → Server | Explicitly leave a room |
| `offer` / `answer` / `ice-candidate` | Bidirectional | WebRTC signaling relay |
| `chat-message` | Bidirectional | Real-time chat |
| `typing` | Bidirectional | Typing indicator |
| `screen-share-start` / `screen-share-stop` | Bidirectional | Screen share notifications |
| `draw` / `clear-board` / `undo-board` / `redo-board` | Bidirectional | Whiteboard sync |
| `file-upload` | Bidirectional | Notify room of a newly shared file |

See `server/README.md` for full payload shapes.

---

## Screenshots

> _Add screenshots here once the app is running locally or deployed._

| Page | Screenshot |
|---|---|
| Landing Page | `screenshots/landing.png` |
| Dashboard | `screenshots/dashboard.png` |
| Meeting Room (Video Grid) | `screenshots/meeting-room.png` |
| Whiteboard | `screenshots/whiteboard.png` |
| Chat Panel | `screenshots/chat.png` |

---

## Future Improvements

- Replace mesh WebRTC with an **SFU** (e.g. mediasoup, LiveKit) to support larger meetings (20+ participants)
- Add **TURN server** support (e.g. via Twilio or coturn) for participants behind restrictive corporate/NAT firewalls
- Add **meeting recording** functionality
- Add **breakout rooms**
- Add **end-to-end encrypted chat**
- Add **calendar integration** (Google Calendar / Outlook) for scheduled meetings
- Add **unit and integration tests** (Jest + React Testing Library, Supertest for API)
- Add **CI/CD pipeline** (GitHub Actions) for automated testing and deployment
- Add **virtual backgrounds** / background blur for video
- Persist whiteboard state to MongoDB so boards survive a server restart mid-meeting

---

## Credits

Built as a Software Engineering Internship project demonstrating full-stack real-time application development with React, Node.js, Express, Socket.io, WebRTC, MongoDB, and Tailwind CSS.

**License:** MIT
