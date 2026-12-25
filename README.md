# PalmPulse — Real-Time Team Chat & Admin Hub

A full-stack, real-time team communication and user administration platform built for the **Palm Mind AI** technical assessment. Designed with a cohesive **Royal Blue SaaS identity**, strict TypeScript across the stack, dual-token JWT authentication, Socket.IO real-time messaging, Redis caching with graceful fallback, and role-based access control.

---

## Live Demo

| Service | URL |
|---|---|
| **Frontend (Vercel)** | https://palm-mind-sand.vercel.app |
| **Backend API (Render)** | https://palm-mind-mc1d.onrender.com/api/health |

> **Note:** The Render free tier sleeps after inactivity. Opening the backend health URL wakes it up in ~30–50 seconds.

### Demo Credentials (Seeded)
| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@palmpulse.dev` | `Admin@1234` |
| **Member** | `user@palmpulse.dev` | `User@1234` |

---

## Assessment Checklist

- [x] **Backend:** Node.js + Express + MongoDB + TypeScript + Socket.IO (`backend/`)
- [x] **User CRUD** with Authentication (Dual JWT) & Authorization (RBAC: `admin` / `user`)
- [x] **Real-time Socket.IO events** (`message:new`, `message:deleted`, `user:joined`, `user:left`, `typing:update`, `presence:update`, `stats:updated`, `room:membership-updated`)
- [x] **Chat history persisted in MongoDB** with cursor-based pagination
- [x] **Live total chat counts, total users, total rooms & online count**
- [x] **Frontend:** React 19 (Next.js 16 App Router) + TypeScript + Tailwind CSS 4 + shadcn/ui (`frontend/`)
- [x] **Live UI updates** listening to Socket.IO events and syncing with TanStack Query & Zustand
- [x] **Clean chat layout:** Navigation sidebar, searchable channels & team members, message history, and multiline composer
- [x] **`.env.example` files & setup guide** included for both `backend/` and `frontend/`

---

## Key Features & Engineering Highlights

### Authentication & Security
- **Dual-Token JWT Auth:** Short-lived **Access Token (`15m`)** + rotating **Refresh Token (`7d`)** stored in **HttpOnly cookies** (`sameSite: "none"` + `secure: true` in production; `"lax"` locally) with **SHA-256 hashed refresh tokens** in MongoDB.
- **Silent Token Refresh:** Axios response interceptor queues concurrent `401` requests and refreshes once via `/api/auth/refresh`.
- **Mandatory Email Verification:** Registering sends a verification link via **Resend** (with safe console-log fallback when `RESEND_API_KEY` is unset). Unverified users cannot sign in (`403 EMAIL_NOT_VERIFIED`).
- **Hardening:** `helmet`, strict CORS, `cookie-parser`, `express-rate-limit`, `bcryptjs` (salt rounds `12`), Zod validation at every API/socket boundary, and centralized `error_middleware.ts`.
- **Account Safety Rules:**
  - Email addresses are **immutable** after registration (`.strict()` Zod schema + read-only UI).
  - Admins **cannot delete themselves** (`400 ADMIN_CANNOT_DELETE_SELF`) and last-admin protection prevents removing/demoting the final admin.
  - Admins can only create **Member (`user`)** accounts from User Management.

### Real-Time Chat & Access Control
- **Group Channels:** `General` is open to everyone. Admins automatically have access to all rooms; members must **Request to Join** non-default rooms and wait for admin **Approve / Reject** (enforced on both REST and Socket.IO).
- **1-to-1 Direct Messages:** Click any teammate (**online or offline**) under **Team Members** to open or create a private DM room (`roomType: "direct"`, unique sparse `directKey` pair).
- **Live Presence & Typing:** Single-source-of-truth presence derived directly from active Socket.IO connections (`io.sockets.sockets`), tight heartbeat (`pingInterval: 10s`, `pingTimeout: 8s`), instant socket eviction when a user is deleted, and debounced typing indicators.
- **Optimistic UI:** Sent messages render instantly with `crypto.randomUUID()` `clientTempId` deduplication and automatic REST fallback if the socket temporarily disconnects.

### Performance & Database Optimization
- **Zero N+1 Queries:** Room message counts use a single MongoDB `$group` aggregation; DM peer profiles use batched `$in` queries; `Message` intentionally denormalizes `roomSlug` and `senderName` for hot reads.
- **Cursor Pagination:** Chat history uses indexed `{ roomSlug: 1, createdAt: -1 }` cursor pagination (`limit + 1` trick avoids extra `countDocuments`).
- **Redis Caching with Graceful Fallback:** `cache_service.ts` uses **Redis (`ioredis`)** when reachable and silently falls back to an **in-memory TTL cache** so reviewers can run the app without installing Redis.
- **Parallel Queries & Memoization:** `Promise.all` for overview counts/pagination, `.lean()` on read-only queries, `React.memo` on `MessageItem`, and Zustand selectors.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Node.js, Express, TypeScript (`strict: true`), MongoDB, Mongoose, Socket.IO, Redis (`ioredis`), Resend, Zod, bcryptjs, JWT, Helmet, `cookie-parser`, `express-rate-limit` |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict: true`), Tailwind CSS 4, shadcn/ui, Lucide React, TanStack Query, Zustand, React Hook Form, Zod v4, Axios, `socket.io-client`, `next-themes`, `date-fns`, Sonner |

---

## Project Structure (Feature-Wise)

```text
palm-mind/
├── backend/
│   ├── src/
│   │   ├── config/          # env_config, db_config, redis_config, resend_config
│   │   ├── features/
│   │   │   ├── auth/        # auth_controller, auth_service, auth_route
│   │   │   ├── users/       # user_model, user_controller, user_service, user_route
│   │   │   ├── rooms/       # room_model, room_controller, room_service, room_route
│   │   │   ├── messages/    # message_model, message_controller, message_service, message_route
│   │   │   └── stats/       # stats_controller, stats_service, stats_route
│   │   ├── shared/
│   │   │   ├── constants/   # app_constants.ts
│   │   │   ├── middlewares/ # auth, authorize, validate, rate_limit, error
│   │   │   ├── services/    # cache_service.ts, email_service.ts
│   │   │   ├── types/       # express.d.ts
│   │   │   ├── utils/       # app_error, async_handler, slug_util, token_util
│   │   │   └── validators/  # common, auth, user, room, message Zod schemas
│   │   ├── sockets/         # socket_manager.ts
│   │   ├── scripts/         # seed_database.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/      # /login, /register, /verify-email
│   │   │   ├── (dashboard)/ # /chat/[slug], /rooms, /admin/dashboard, /admin/users, /profile
│   │   │   ├── layout.tsx   # Inter font, ThemeProvider, QueryProvider, Toaster
│   │   │   └── page.tsx     # Public Royal Blue SaaS Landing Page
│   │   ├── components/
│   │   │   ├── layout/      # AppShell (unified sticky navbar + sidebar), AdminAccessDenied, ThemeToggle
│   │   │   └── ui/          # shadcn/ui components
│   │   ├── features/        # auth, chat, rooms, stats, users (types, schemas, api, store, hooks, components)
│   │   ├── lib/             # api_client, socket_client, format_utils, utils
│   │   ├── providers/       # QueryProvider, ThemeProvider, SocketProvider
│   │   └── types/           # api_types.ts
│   ├── .env.example
│   └── package.json
│
├── PRD.md                   # Product Requirements Document
├── AGENT_RULES.md           # Engineering, security & DB optimization standards
├── UI_THEME_RULES.md        # Royal Blue design system tokens & rules
└── PHASES.md                # Implementation checklist
```

---

## Local Setup (No Docker Required)

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Redis** *(optional — automatically falls back to in-memory TTL cache)*
- **Resend API key** *(optional — verification links log to the backend terminal)*

### 1. Clone the repository
```bash
git clone https://github.com/Naren1122/palm-mind.git
cd palm-mind
```

### 2. Setup & Run Backend (`backend/`)
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and strong JWT secrets
npm run seed
npm run dev
```
The API and Socket.IO server run at **`http://localhost:5000`**. Verify with:
```text
http://localhost:5000/api/health
```

### 3. Setup & Run Frontend (`frontend/`)
Open a new terminal:
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## Environment Variables

### `backend/.env.example`
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

MONGODB_URI=mongodb://127.0.0.1:27017/palm_mind

JWT_ACCESS_SECRET=replace_with_a_strong_access_secret_at_least_32_chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=replace_with_a_strong_refresh_secret_at_least_32_chars
JWT_REFRESH_EXPIRES_IN=7d

# Optional: Redis (falls back gracefully to in-memory TTL cache if unreachable)
REDIS_URL=redis://127.0.0.1:6379

# Optional: Resend (logs verification link to server console if not set)
RESEND_API_KEY=
EMAIL_FROM=PalmPulse <onboarding@resend.dev>
```

### `frontend/.env.example`
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

---

## REST API Reference (`/api`)

### Health & Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | API & cache health check (`redis` or `in-memory-fallback`) |
| `POST` | `/auth/register` | Public | Register unverified user & send verification email |
| `POST` | `/auth/login` | Public | Login verified user & set `15m` / `7d` HttpOnly cookies |
| `POST` | `/auth/refresh` | Cookie/Body | Rotate refresh token & issue new access token |
| `POST` | `/auth/logout` | Public | Revoke stored refresh token hash & clear cookies |
| `GET` | `/auth/me` | Auth | Fetch current authenticated user |
| `GET` | `/auth/verify-email?token=...` | Public | Verify email, issue session cookies & activate account |
| `POST` | `/auth/resend-verification` | Rate-limited | Resend verification email by `{ email }` or session |

### Users
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users/directory` | Auth | Safe teammate list for 1-to-1 DMs (`?search=`) |
| `GET` | `/users` | Admin | Paginated user list (`?page=&limit=&search=&role=`) |
| `POST` | `/users` | Admin | Create a new **Member (`user`)** account |
| `GET` | `/users/:id` | Admin / Self | Get single user profile |
| `PATCH` | `/users/:id` | Admin / Self | Update user (email immutable; only admin changes role) |
| `DELETE` | `/users/:id` | Admin / Self | Delete user (admins cannot delete self; evicts live sockets) |

### Rooms & Direct Messages
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/rooms` | Auth | Group rooms (with membership status & `$group` counts) + user's DMs |
| `POST` | `/rooms/direct` | Auth | Get or create unique 1-to-1 DM room (`{ targetUserId }`) |
| `POST` | `/rooms` | Admin | Create group room (auto-generates unique slug) |
| `GET` | `/rooms/:slug` | Auth | Get room details |
| `POST` | `/rooms/:slug/request-join` | Auth | Request access to a non-default group room |
| `POST` | `/rooms/:slug/leave` | Auth | Leave a non-default group room |
| `GET` | `/rooms/:slug/members` | Admin | View approved members & pending join requests |
| `POST` | `/rooms/:slug/requests/:userId/approve` | Admin | Approve a pending join request |
| `POST` | `/rooms/:slug/requests/:userId/reject` | Admin | Reject a pending join request |
| `DELETE` | `/rooms/:slug/members/:userId` | Admin | Remove a member from a room |
| `DELETE` | `/rooms/:slug` | Admin | Delete a non-default room and its messages |

### Messages & Stats
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/rooms/:slug/messages` | Approved Member / Admin | Cursor-paginated chat history (`?cursor=&limit=30`) |
| `POST` | `/rooms/:slug/messages` | Approved Member / Admin | REST fallback to send a message (also emits over Socket.IO) |
| `DELETE` | `/messages/:id` | Owner / Admin | Delete message & broadcast removal |
| `GET` | `/stats/overview` | Auth | Cached `{ totalUsers, totalMessages, totalRooms, onlineUsers }` |

---

## Socket.IO Events

| Direction | Event | Payload / Purpose |
|---|---|---|
| Client → Server | `room:join` | `{ slug }` — validates room access before joining |
| Client → Server | `room:leave` | `{ slug }` — leaves room & clears typing state |
| Client → Server | `message:send` | `{ slug, content, clientTempId? }` — Zod-validated, persisted, broadcast |
| Client → Server | `typing:start` / `typing:stop` | `{ slug }` — room-scoped typing state |
| Server → Client | `message:new` | `MessageDTO` appended live (deduplicated via `clientTempId`) |
| Server → Client | `message:deleted` | `{ messageId, slug }` |
| Server → Client | `user:joined` / `user:left` | Live system notice & toast notification |
| Server → Client | `typing:update` | `{ slug, users }` |
| Server → Client | `presence:update` | `{ onlineCount, users }` |
| Server → Client | `stats:updated` | `{ totalUsers, totalMessages, totalRooms, onlineUsers }` |
| Server → Client | `room:membership-updated` | `{ slug }` — refreshes room lists & approval panels live |
| Server → Client | `error:event` | `{ message, code? }` |

---

## Production Build Verification

```bash
# Backend
cd backend && npm run typecheck && npm run build

# Frontend
cd frontend && npx tsc --noEmit && npm run build
```

Both applications compile cleanly with **0 TypeScript errors** (`strict: true`).
