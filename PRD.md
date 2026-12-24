# Product Requirements Document (PRD)

## Project Name: **PalmPulse** — Real-Time Team Chat & Admin Hub

**Prepared for:** Palm Mind AI (Technical Assessment — 48-Hour Deadline)  
**Author:** Candidate  
**Version:** 1.0  
**Docker:** Not used for now (local setup / MongoDB Atlas / optional Redis)

---

## 1. Overview & Objective

**PalmPulse** is a full-stack, real-time multi-room chat workspace with role-based user management and live analytics. It fulfills 100% of the Palm Mind AI assessment requirements while showcasing production-ready engineering practices: TypeScript across the stack, class-based controllers, Zod + React Hook Form validation, Redis caching with graceful fallback, Resend email integration, Socket.IO real-time architecture, and a modern Next.js + shadcn/ui interface.

### Assessment Requirement Checklist
- [x] **Backend:** Node.js + Express + MongoDB + TypeScript + Socket.IO
- [x] **User CRUD** with Authentication (JWT) & Authorization (RBAC: `admin` / `user`)
- [x] **Real-time events** emitted via Socket.IO (`message`, `user:join`, `user:leave`, typing, presence, live stats)
- [x] **Chat history persisted** in MongoDB
- [x] **Total chat counts & total users** displayed live
- [x] **Frontend:** React (via Next.js App Router) + TypeScript + Tailwind CSS + shadcn/ui
- [x] **Live UI updates** listening to Socket.IO events (`message`, `user:join`, etc.)
- [x] **Layout:** Clean chat message list + message input box
- [x] **Documentation:** `README.md` setup guide and `.env.example` files for both apps

---

## 2. Tech Stack

### Backend (`server/`)
| Layer | Technology | Purpose |
|---|---|---|
| Runtime & Framework | Node.js, Express, TypeScript | REST API server with **class-based controllers** |
| Database | MongoDB + Mongoose | Users, Rooms, and Chat Messages persistence |
| Real-Time | Socket.IO | Bidirectional live chat, join/leave events, typing, online presence, live stats |
| Validation | Zod | Request body/query/params validation middleware |
| Caching | Redis (`ioredis`) + in-memory fallback | Cache live stats & recent messages; falls back gracefully if Redis is unavailable |
| Email | Resend (with console fallback) | Email verification & welcome email on registration |
| Auth & Security | JWT, bcryptjs, `cookie-parser`, Helmet, CORS, `express-rate-limit` | Secure HttpOnly cookie/Bearer auth, password hashing, HTTP headers, rate limiting |
| Identifiers | MongoDB `ObjectId`, **slug** (rooms), **UUID** (optional via `crypto.randomUUID()`) | Primary IDs use ObjectId; rooms use URL-friendly slugs; UUID only for optimistic UI `tempId` / deduplication |

### Frontend (`client/`)
| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js (App Router) + React + TypeScript | Modern full-featured React frontend |
| Styling & UI | Tailwind CSS + **shadcn/ui** + `lucide-react` + `next-themes` | Accessible, polished UI components with dark/light mode |
| Server State | **TanStack Query** (`@tanstack/react-query`) | Caching, search/pagination, cursor chat history, auto invalidation |
| Client / Realtime State | **Zustand** | Lightweight store for auth user, online users, typing indicators, active room |
| Forms & Validation | React Hook Form (`react-hook-form`) + Zod (`@hookform/resolvers`) | Email validation, auth forms, room/user CRUD forms |
| Real-Time Client | `socket.io-client` | Listen & emit real-time chat/presence/stats events |
| HTTP Client | Axios (with auth interceptors & `withCredentials`) | REST API communication |
| Utilities & Motion | `date-fns`, `framer-motion` (optional), `sonner` | Clean timestamps, subtle UI animations, toast notifications |

---

## 3. Architecture, Feature-Wise Structure & Naming Conventions

Both backend and frontend use a **feature-based (modular) architecture** so all related logic lives together instead of being scattered by file type.

```text
Request  ──►  Middleware (auth, authorize, validate, rateLimit)
               │
               ▼
      Feature Controller (class-based)
               │
               ▼
      Feature Service (business logic + Redis cache)
               │
               ▼
       Feature Model (Mongoose / MongoDB)
```

### 3.1 Naming Conventions
| Element | Convention | Example |
|---|---|---|
| Feature folders | lowercase / kebab-case | `auth/`, `users/`, `rooms/`, `messages/`, `stats/` |
| Backend files | `snake_case` with role suffix | `auth_controller.ts`, `auth_service.ts`, `auth_route.ts`, `auth_validator.ts`, `user_model.ts` |
| Frontend files | `snake_case` with role suffix (components `PascalCase` or `snake_case`—consistent `snake_case` for modules, `PascalCase` for React components) | `auth_schema.ts`, `auth_api.ts`, `auth_store.ts`, `use_auth.ts`, `LoginForm.tsx`, `MessageList.tsx` |
| Classes | `PascalCase` | `AuthController`, `UserService`, `SocketManager`, `CacheService`, `AppError` |
| Functions / methods | `camelCase` (verb-first) | `registerUser()`, `getRoomBySlug()`, `sendVerificationEmail()`, `invalidateStatsCache()` |
| React Hooks | `camelCase` starting with `use` | `useAuth()`, `useRoomMessages()`, `useUsersList()`, `useOverviewStats()` |
| Types / Interfaces | `PascalCase` | `UserDTO`, `RoomDTO`, `MessageDTO`, `OverviewStats`, `ApiResponse<T>` |
| Constants / Env keys | `UPPER_SNAKE_CASE` | `DEFAULT_ROOMS`, `STATS_CACHE_KEY`, `JWT_SECRET`, `REDIS_URL` |
| Socket events | `resource:action` | `message:send`, `message:new`, `user:joined`, `stats:updated` |

### 3.2 Folder Structure

```text
palm mind/
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env_config.ts               # Zod-validated environment variables
│   │   │   ├── db_config.ts                # MongoDB connection
│   │   │   ├── redis_config.ts             # Redis client + graceful in-memory fallback
│   │   │   └── resend_config.ts            # Resend email client + console fallback
│   │   │
│   │   ├── features/                       # Feature-wise backend modules
│   │   │   ├── auth/
│   │   │   │   ├── auth_controller.ts      # AuthController class
│   │   │   │   ├── auth_service.ts         # AuthService class (register, login, verify)
│   │   │   │   ├── auth_route.ts           # /api/auth routes
│   │   │   │   └── auth_validator.ts       # Zod schemas for auth requests
│   │   │   ├── users/
│   │   │   │   ├── user_model.ts           # Mongoose User schema & indexes
│   │   │   │   ├── user_controller.ts      # UserController class (CRUD + RBAC)
│   │   │   │   ├── user_service.ts         # UserService class
│   │   │   │   ├── user_route.ts           # /api/users routes
│   │   │   │   └── user_validator.ts       # Zod schemas for user CRUD
│   │   │   ├── rooms/
│   │   │   │   ├── room_model.ts           # Mongoose Room schema (unique slug)
│   │   │   │   ├── room_controller.ts      # RoomController class
│   │   │   │   ├── room_service.ts         # RoomService class
│   │   │   │   ├── room_route.ts           # /api/rooms routes
│   │   │   │   └── room_validator.ts       # Zod schemas for rooms
│   │   │   ├── messages/
│   │   │   │   ├── message_model.ts        # Mongoose Message schema & compound indexes
│   │   │   │   ├── message_controller.ts   # MessageController class (cursor pagination)
│   │   │   │   ├── message_service.ts      # MessageService class
│   │   │   │   ├── message_route.ts        # /api/rooms/:slug/messages & /api/messages routes
│   │   │   │   └── message_validator.ts    # Zod schemas for messages
│   │   │   └── stats/
│   │   │       ├── stats_controller.ts     # StatsController class
│   │   │       ├── stats_service.ts        # StatsService class (Redis-cached counts)
│   │   │       └── stats_route.ts          # /api/stats routes
│   │   │
│   │   ├── shared/
│   │   │   ├── middlewares/
│   │   │   │   ├── auth_middleware.ts      # Verify JWT (cookie or Bearer)
│   │   │   │   ├── authorize_middleware.ts # RBAC guard (admin / user)
│   │   │   │   ├── validate_middleware.ts  # Zod request validator
│   │   │   │   ├── rate_limit_middleware.ts
│   │   │   │   └── error_middleware.ts     # Centralized error handler
│   │   │   ├── services/
│   │   │   │   ├── cache_service.ts        # Unified Redis / in-memory cache wrapper
│   │   │   │   └── email_service.ts        # Verification & welcome emails (Resend)
│   │   │   └── utils/
│   │   │       ├── app_error.ts            # AppError class
│   │   │       ├── async_handler.ts        # Express async error wrapper
│   │   │       └── slug_util.ts            # Generate URL-friendly slugs
│   │   │
│   │   ├── sockets/
│   │   │   └── socket_manager.ts           # SocketManager class (JWT handshake + events)
│   │   ├── scripts/
│   │   │   └── seed_database.ts            # Seed default rooms & demo admin/user accounts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── client/
│   ├── src/
│   │   ├── app/                            # Next.js App Router pages (thin route shells)
│   │   │   ├── (auth)/
│   │   │   │   ├── login/page.tsx
│   │   │   │   ├── register/page.tsx
│   │   │   │   └── verify-email/page.tsx
│   │   │   ├── (dashboard)/
│   │   │   │   ├── layout.tsx              # Sidebar (rooms + live stats) + Header
│   │   │   │   ├── chat/
│   │   │   │   │   ├── page.tsx            # Redirects to /chat/general
│   │   │   │   │   └── [slug]/page.tsx     # Real-time room chat page
│   │   │   │   ├── admin/
│   │   │   │   │   └── users/page.tsx      # Admin User CRUD page
│   │   │   │   └── profile/page.tsx        # Self profile update/delete page
│   │   │   ├── layout.tsx
│   │   │   ├── globals.css
│   │   │   └── page.tsx
│   │   │
│   │   ├── features/                       # Feature-wise frontend modules
│   │   │   ├── auth/
│   │   │   │   ├── components/
│   │   │   │   │   ├── LoginForm.tsx
│   │   │   │   │   ├── RegisterForm.tsx
│   │   │   │   │   └── VerifyEmailCard.tsx
│   │   │   │   ├── auth_api.ts             # Axios calls for auth
│   │   │   │   ├── auth_schema.ts          # Zod schemas for RHF
│   │   │   │   ├── auth_store.ts           # Zustand auth store
│   │   │   │   ├── auth_types.ts
│   │   │   │   └── use_auth.ts             # TanStack Query + auth actions hook
│   │   │   ├── chat/
│   │   │   │   ├── components/
│   │   │   │   │   ├── ChatRoomView.tsx
│   │   │   │   │   ├── MessageList.tsx
│   │   │   │   │   ├── MessageItem.tsx     # Memoized with React.memo
│   │   │   │   │   ├── MessageInput.tsx
│   │   │   │   │   ├── TypingIndicator.tsx
│   │   │   │   │   └── OnlineUsersList.tsx
│   │   │   │   ├── chat_api.ts             # Messages cursor-pagination API
│   │   │   │   ├── chat_schema.ts          # Zod message validation schema
│   │   │   │   ├── chat_store.ts           # Zustand (online users, typing, active room)
│   │   │   │   ├── chat_types.ts
│   │   │   │   └── use_room_messages.ts    # TanStack Query infinite query hook
│   │   │   ├── rooms/
│   │   │   │   ├── components/
│   │   │   │   │   ├── RoomSidebar.tsx
│   │   │   │   │   └── CreateRoomDialog.tsx
│   │   │   │   ├── room_api.ts
│   │   │   │   ├── room_schema.ts
│   │   │   │   ├── room_types.ts
│   │   │   │   └── use_rooms.ts
│   │   │   ├── users/
│   │   │   │   ├── components/
│   │   │   │   │   ├── UserTable.tsx
│   │   │   │   │   ├── UserFormDialog.tsx
│   │   │   │   │   ├── DeleteUserDialog.tsx
│   │   │   │   │   └── ProfileCard.tsx
│   │   │   │   ├── user_api.ts
│   │   │   │   ├── user_schema.ts
│   │   │   │   ├── user_types.ts
│   │   │   │   └── use_users.ts            # TanStack Query CRUD hooks
│   │   │   └── stats/
│   │   │       ├── components/
│   │   │       │   └── LiveStatsCards.tsx
│   │   │       ├── stats_api.ts
│   │   │       ├── stats_types.ts
│   │   │       └── use_overview_stats.ts
│   │   │
│   │   ├── components/
│   │   │   ├── ui/                         # shadcn/ui primitives
│   │   │   └── layout/                     # AppSidebar, Header, UserMenu, ThemeToggle
│   │   ├── providers/
│   │   │   ├── QueryProvider.tsx           # TanStack Query provider
│   │   │   ├── ThemeProvider.tsx           # next-themes dark/light mode provider
│   │   │   └── SocketProvider.tsx          # Socket.IO listener & cache sync
│   │   └── lib/
│   │       ├── api_client.ts               # Axios instance (withCredentials + interceptors)
│   │       ├── socket_client.ts            # Socket.IO singleton helper
│   │       └── utils.ts                    # shadcn cn() helper
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── PRD.md
└── README.md
```

---

## 4. Database Schema (MongoDB / Mongoose)

### 4.1 `User`
```ts
{
  _id: ObjectId,
  name: string,                   // required, trimmed
  email: string,                  // required, unique, lowercase, indexed
  password: string,               // bcrypt hashed, select: false
  role: "user" | "admin",         // default: "user"
  avatar?: string,
  isEmailVerified: boolean,       // default: false
  verificationToken?: string,     // hashed token or UUID-based token
  verificationTokenExpires?: Date,
  lastSeenAt?: Date,
  createdAt: Date,
  updatedAt: Date
}
```
**Indexes:** `{ email: 1 }` (unique), `{ role: 1 }`, `{ createdAt: -1 }`.

### 4.2 `Room`
```ts
{
  _id: ObjectId,
  name: string,                   // e.g. "AI Lab"
  slug: string,                   // unique, lowercase, e.g. "ai-lab" (used in /chat/ai-lab)
  description?: string,
  createdBy: ObjectId,            // ref: User
  isDefault: boolean,             // default rooms: general, engineering, ai-lab, support
  createdAt: Date,
  updatedAt: Date
}
```
**Indexes:** `{ slug: 1 }` (unique).

### 4.3 `Message`
```ts
{
  _id: ObjectId,
  room: ObjectId,                 // ref: Room (indexed)
  roomSlug: string,               // denormalized for fast query/broadcast
  sender?: ObjectId,              // ref: User (null for system messages)
  senderName: string,             // snapshot for fast rendering
  content: string,                // required, trimmed, max 2000 chars
  type: "text" | "system",        // "system" for user join/leave notices
  clientTempId?: string,          // optional UUID from client for optimistic UI deduplication
  createdAt: Date,
  updatedAt: Date
}
```
**Indexes:** `{ room: 1, createdAt: -1 }`, `{ roomSlug: 1, createdAt: -1 }`, `{ sender: 1 }`.

---

## 5. REST API Specification

Base URL: `/api`

### 5.1 Auth Routes (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register user, validate email (Zod), send verification email via Resend, issue access (15m) + refresh (7d) tokens, emit `stats:updated` |
| `POST` | `/auth/login` | Public | Login with email/password, issue access (15m) + refresh (7d) HttpOnly cookies/tokens |
| `POST` | `/auth/refresh` | Refresh Token | Rotate refresh token (7d) and issue a new access token (15m) |
| `POST` | `/auth/logout` | Auth | Clear auth cookies and revoke stored refresh token hash |
| `GET` | `/auth/me` | Auth | Get currently authenticated user |
| `GET` | `/auth/verify-email?token=...` | Public | Verify user email address |
| `POST` | `/auth/resend-verification` | Auth | Resend verification email (rate-limited) |

### 5.2 User CRUD Routes (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users` | Admin | List users (pagination, search by name/email, filter by role) |
| `GET` | `/users/:id` | Admin or Self | Get single user profile |
| `POST` | `/users` | Admin | Create a new user (assign role) & invalidate stats cache |
| `PATCH` | `/users/:id` | Admin or Self | Update user (only Admin can change `role`) |
| `DELETE` | `/users/:id` | Admin or Self | Delete user & invalidate stats cache, emit `stats:updated` |

### 5.3 Room Routes (`/api/rooms`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/rooms` | Auth | List all chat rooms (with cached message counts) |
| `GET` | `/rooms/:slug` | Auth | Get room details by **slug** |
| `POST` | `/rooms` | Admin | Create a new room (auto-generates unique **slug**) |
| `DELETE` | `/rooms/:slug` | Admin | Delete a non-default room |

### 5.4 Message Routes (`/api/messages`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/rooms/:slug/messages` | Auth | Fetch chat history with **cursor-based pagination** (`?cursor=<iso/id>&limit=30`) |
| `POST` | `/rooms/:slug/messages` | Auth | REST fallback to persist a message (also emitted via Socket.IO) |
| `DELETE` | `/messages/:id` | Admin or Owner | Delete a message, invalidate cache, emit `message:deleted` |

### 5.5 Stats Routes (`/api/stats`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/stats/overview` | Auth | Returns `{ totalUsers, totalMessages, totalRooms, onlineUsers }` (Redis-cached, TTL 60s, invalidated on mutations) |

---

## 6. Socket.IO Event Specification

Authentication: JWT verified in `io.use()` handshake middleware via `socket.handshake.auth.token` (or cookie).

### Client → Server Events
| Event | Payload | Description |
|---|---|---|
| `room:join` | `{ slug: string }` | Join a room channel, notify others with `user:joined` |
| `room:leave` | `{ slug: string }` | Leave a room channel, notify others with `user:left` |
| `message:send` | `{ slug: string, content: string, tempId?: string }` | Validate with Zod, save to MongoDB, invalidate stats cache, broadcast `message:new` |
| `typing:start` | `{ slug: string }` | Broadcast typing indicator to others in room |
| `typing:stop` | `{ slug: string }` | Stop typing indicator |

### Server → Client Events
| Event | Payload | Description |
|---|---|---|
| `message:new` | `MessageDTO` (includes optional `clientTempId`) | New message appended live to UI (deduplicated via `tempId` UUID) |
| `message:deleted` | `{ messageId: string, slug: string }` | Remove deleted message from UI |
| `user:joined` | `{ user: { id, name, role }, slug: string, timestamp: string }` | Live system notice + toast notification |
| `user:left` | `{ user: { id, name }, slug: string, timestamp: string }` | Live system notice when user leaves room/disconnects |
| `typing:update` | `{ slug: string, users: Array<{ id, name }> }` | Show who is currently typing |
| `presence:update` | `{ onlineCount: number, users: Array<{ id, name, role }> }` | Live online users list |
| `stats:updated` | `{ totalUsers, totalMessages, totalRooms, onlineUsers }` | Real-time update for Total Users & Total Chats counters |
| `error:event` | `{ message: string, code?: string }` | Validation/auth errors over socket |

---

## 7. Functional Requirements — Frontend (Next.js + shadcn/ui)

1. **Auth Pages (`/login`, `/register`, `/verify-email`)**
   - Built with **React Hook Form + Zod** + shadcn `Form`, `Input`, `Button`, `Card`.
   - Strict email validation (format, trimmed, lowercase) and password strength feedback.
   - Displays inline validation errors and toast notifications (`sonner`).
2. **Primary Chat Workspace (`/chat/[slug]`)**
   - Defaults to `/chat/general` immediately after login.
   - **Sidebar:** Room list (using slugs), **Live Stats** (`Total Users`, `Total Messages`, `Online Now`), online users avatars, link to Profile & Admin panel (role-gated).
   - **Main Area:** Room header (name, slug, online count), **scrollable message list** (live updates, auto-scroll on new message, "Load older messages" button), typing indicator, and **message input box** (Enter to send, Shift+Enter for newline).
   - **Live Events:** Joins/leaves appear as subtle inline system messages + optional toast; messages use optimistic UI with `crypto.randomUUID()`.
3. **Admin User Management (`/admin/users`)**
   - Accessible only to `admin` role (redirects non-admins).
   - shadcn `Table` with search input, role filter, pagination, **Create User** dialog, **Edit User/Role** dialog, and **Delete Confirmation** (`AlertDialog`).
4. **Profile Page (`/profile`)**
   - Users can view/edit their own name/email and delete their own account.
   - Shows email verification badge with a "Resend Verification Email" button if unverified.

---

## 8. Performance Optimization Strategy

1. **Redis Caching + Graceful Fallback**
   - Cache `stats:overview` and recent room messages in Redis.
   - Invalidate keys immediately on user create/delete or message create/delete.
   - Automatically switch to an in-memory `Map` cache with TTL if Redis is not running locally (zero crash guarantee for reviewers).
2. **MongoDB Indexing & Cursor Pagination**
   - Compound indexes on `{ roomSlug: 1, createdAt: -1 }` and unique indexes on `email` and `slug`.
   - Cursor-based pagination avoids slow `skip()` queries on large chat histories.
3. **Frontend Optimization**
   - `React.memo` on message rows to prevent full list re-renders when typing or receiving new messages.
   - Debounced `typing:start` / `typing:stop` socket emissions.
   - Optimistic message rendering with optional `crypto.randomUUID()` `tempId` for zero-latency feel.
4. **Security & Reliability**
   - `helmet` for secure HTTP headers.
   - `express-rate-limit` on auth and message routes.
   - Centralized error handler (`AppError` class) with consistent JSON responses.

---

## 9. Environment Variables (`.env.example`)

### `server/.env.example`
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

MONGODB_URI=mongodb://127.0.0.1:27017/palmpulse

JWT_ACCESS_SECRET=your_super_secret_access_key_change_me
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_super_secret_refresh_key_change_me
JWT_REFRESH_EXPIRES_IN=7d

# Optional: Redis (falls back to in-memory cache if not set or unreachable)
REDIS_URL=redis://127.0.0.1:6379

# Optional: Resend (logs verification link to console if not set)
RESEND_API_KEY=
EMAIL_FROM=PalmPulse <onboarding@resend.dev>
```

### `client/.env.example`
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

---

## 10. Non-Goals (Keeping Scope Tight for 48 Hours)
- No Docker setup (deferred for now as requested).
- No file/image uploads or voice/video calls.
- No end-to-end encryption or microservices split.
- No complex OAuth providers (email/password JWT + verification is cleaner and directly meets the prompt).

---

## 11. 48-Hour Implementation Milestones

| Phase | Deliverable |
|---|---|
| **Phase 1: Backend Core** | Project setup, TypeScript config, MongoDB, Redis+fallback, Resend+fallback, models, Zod validators, class-based controllers, Auth + User CRUD + Room + Message + Stats REST APIs, seed script |
| **Phase 2: Real-Time Engine** | `SocketManager` class with JWT handshake auth, room join/leave, message persistence & broadcast, typing indicator, online presence, live stats events |
| **Phase 3: Frontend Setup** | Next.js App Router + Tailwind + shadcn/ui setup, AuthContext, SocketContext, Axios client, Zod schemas |
| **Phase 4: UI & Integration** | Login/Register/Verify Email (RHF+Zod), Chat Workspace (`/chat/[slug]`), Live Stats, Profile page, Admin User CRUD table |
| **Phase 5: Polish & Submission** | Optimistic UI & memoization, edge-case testing, `.env.example` files, thorough `README.md` with setup, API docs, Socket events, and architecture overview |

---

## 12. Success Criteria
- A reviewer can clone the repo, install dependencies, configure `.env` from `.env.example`, optionally run `npm run seed`, and run both backend and frontend with zero crashes (even without Redis or a Resend API key).
- Registering a user increments **Total Users** live in open browser sessions.
- Sending a message saves it to MongoDB, renders instantly in the sender's and receiver's browsers, and increments **Total Messages** live.
- Joining a room emits a live `user:joined` event visible to other users.
- Regular users cannot access Admin CRUD routes (403 Forbidden); Admins can perform full CRUD on users.
