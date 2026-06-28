# ConnectHub — Client (Frontend)

React + Vite frontend for the ConnectHub real-time collaboration app. Handles UI, WebRTC peer connections, Socket.io client events, and REST API calls to the backend.

---

## Table of Contents

- [Frontend Architecture](#frontend-architecture)
- [Component Structure](#component-structure)
- [State Management](#state-management)
- [Routing](#routing)
- [Tailwind Setup](#tailwind-setup)
- [Running the Client](#running-the-client)
- [Build Process](#build-process)
- [Deployment to Vercel](#deployment-to-vercel)
- [Troubleshooting](#troubleshooting)

---

## Frontend Architecture

```
src/
├── components/    # Reusable, mostly presentational UI pieces
├── pages/          # Route-level screens (one per URL path)
├── hooks/            # Custom hooks containing business logic (WebRTC, chat, whiteboard)
├── context/           # Global state via React Context (Auth, Theme)
├── services/            # Thin wrappers around Axios (REST) and Socket.io (real-time)
└── utils/                 # Pure helper functions (formatting, avatars, etc.)
```

**Design principle:** Pages compose hooks + components. Hooks own the actual logic (e.g. `useWebRTC` owns all `RTCPeerConnection` management). Components are kept "dumb" — they receive data and callbacks as props and render UI. This separation makes each piece independently testable and easy to explain in an interview: *"the WebRTC logic lives in one hook, the UI that displays video lives in another component — they don't know about each other's internals."*

---

## Component Structure

| Component | Responsibility |
|---|---|
| `VideoGrid` / `VideoTile` | Renders the responsive grid of local + remote video streams |
| `MeetingControls` | Bottom toolbar: mic, camera, screen share, whiteboard, chat, files, leave |
| `ChatPanel` | Real-time chat sidebar with typing indicators |
| `FilePanel` | File upload/download sidebar with image preview |
| `ParticipantsPanel` | List of everyone currently in the meeting |
| `Whiteboard` | Full-screen Fabric.js collaborative drawing canvas |
| `Navbar` | Top nav for dashboard/profile pages (not shown in-meeting) |
| `Avatar` | Profile picture or initials-based fallback avatar |
| `ProtectedRoute` | Redirects unauthenticated users to `/login` |
| `ThemeToggle` | Dark/light mode switch |
| `LoadingSpinner` | Reusable loading indicator |

## Custom Hooks

| Hook | Responsibility |
|---|---|
| `useWebRTC` | Manages local camera/mic stream, mesh `RTCPeerConnection`s, screen sharing, mic/camera toggles |
| `useChat` | Manages chat message list, typing indicators, join/leave system messages |
| `useWhiteboard` | Manages whiteboard broadcast/subscribe logic (undo/redo history, socket events) |

---

## State Management

This project intentionally uses **React Context + hooks** rather than a heavier state library (Redux, Zustand, etc.) — appropriate for the app's scope and easy to explain:

- **`AuthContext`** — current user, login/register/logout actions, session persistence via `localStorage` + a `/api/auth/profile` check on load.
- **`ThemeContext`** — dark/light mode, persisted to `localStorage`, applied via a `dark` class on `<html>` (Tailwind's `darkMode: "class"` strategy).
- **Component-local state** (`useState`) — for forms, panel visibility, upload progress, etc.
- **Hook-encapsulated state** — `useWebRTC` and `useChat` each own their own state (streams, messages) and expose it + actions to whichever page uses them (`MeetingRoom`).

No global state library was needed because most real-time state (video streams, chat messages) is naturally scoped to a single meeting page rather than the whole app.

---

## Routing

Routing is handled by **React Router v6** in `App.jsx`:

| Path | Page | Protected? |
|---|---|---|
| `/` | `Landing` | No |
| `/login` | `Login` | No |
| `/register` | `Register` | No |
| `/dashboard` | `Dashboard` | Yes |
| `/profile` | `Profile` | Yes |
| `/meeting/:roomId` | `MeetingRoom` | Yes |
| `*` | `NotFound` | No |

Protected routes are wrapped in `<ProtectedRoute>`, which checks `AuthContext`'s `isAuthenticated` flag and redirects to `/login` (preserving the intended destination) if the user isn't logged in.

---

## Tailwind Setup

This project uses **Tailwind CSS v3** (the standard, widely-documented config-based setup) rather than v4's newer CSS-first approach, for maximum compatibility with common tutorials and interview familiarity.

- `tailwind.config.js` — defines `darkMode: "class"`, custom `primary` color palette, custom animations (`fade-in`, `slide-up`).
- `postcss.config.js` — wires Tailwind + Autoprefixer into the build.
- `src/index.css` — contains `@tailwind` directives plus reusable component classes (`.btn-primary`, `.input-field`, `.card`, etc.) defined via `@layer components`.

To add a new reusable style, add it to the `@layer components` block in `index.css` rather than repeating long utility class strings across components.

---

## Running the Client

```bash
cd client
npm install
npm run dev
```

**Expected output:**
```
VITE vX.X.X  ready in XXX ms
➜  Local:   http://localhost:5173/
```

Make sure `client/.env` exists (copy from `.env.example`) and points to your running backend:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Build Process

```bash
npm run build
```

This runs `vite build`, producing an optimized static bundle in `client/dist/`. To preview the production build locally:

```bash
npm run preview
```

**Expected output:** a `dist/` folder containing `index.html`, hashed JS/CSS bundles, and any static assets.

> **Note:** the production bundle includes Fabric.js (for the whiteboard), which is a relatively large library — you may see a Vite warning about chunk size. This is expected and not a functional issue; it could be addressed later with code-splitting (e.g. lazy-loading the `Whiteboard` component) as a future optimization.

---

## Deployment to Vercel

1. Push the repo to GitHub.
2. In Vercel, import the project and set:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variables in Vercel's project settings:
   - `VITE_API_URL` → your deployed Render backend URL + `/api`
   - `VITE_SOCKET_URL` → your deployed Render backend URL
4. Deploy.

The included `vercel.json` adds a rewrite rule so client-side routes (e.g. `/dashboard`, `/meeting/abc123`) work correctly on page refresh/direct navigation (without it, Vercel would return a 404 for any path other than `/`).

---

## Troubleshooting

| Issue | Likely Cause | Fix |
|---|---|---|
| Blank page after build | Wrong `VITE_API_URL`/`VITE_SOCKET_URL` causing a startup error | Check browser console; verify env vars are set in Vercel and redeployed |
| Camera/mic permission prompt never appears | Site not served over HTTPS or `localhost` | WebRTC `getUserMedia` requires a secure context — use `localhost` in dev, HTTPS in production (Vercel provides this automatically) |
| Video tile shows avatar instead of camera | Camera permission denied, or `isCameraOn` toggled off | Check browser permissions; click the camera icon in `MeetingControls` |
| Whiteboard shapes appear for me but not others | Socket not connected, or different `roomId` | Check the Room ID matches exactly; check Network tab for the WebSocket connection status |
| 404 on refreshing `/meeting/abc123` in production | Missing SPA rewrite rule | Ensure `vercel.json` is present and deployed |
| `npm run dev` fails with "port already in use" | Another process is using port 5173 | Stop it, or run `npm run dev -- --port 5174` |
| Dark mode doesn't persist after refresh | `localStorage` blocked (private browsing) | Expected in strict private browsing modes; works normally otherwise |
