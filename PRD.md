# Product Requirements Document (PRD)

## Project Name: **PalmPulse** — Real-Time Team Chat & Admin Hub

**Prepared for:** Palm Mind AI (Technical Assessment)  
**Version:** 2.0 (Synced with Implemented Codebase)  
**Status:** Backend & Frontend Complete (Build Verified — 0 TypeScript Errors)  
**Docker:** Not used (local MongoDB Atlas / local MongoDB, optional Redis & Resend with graceful fallbacks)

---

## 1. Overview

**PalmPulse** is a full-stack, real-time team communication and administration SaaS platform built with a **Royal Blue design identity (`#0750B5`)**, strict TypeScript across both apps, function-based layered architecture, dual-token JWT authentication (`15m` access + `7d` refresh rotation), Redis caching with graceful in-memory fallback, Resend email verification, and Socket.IO real-time messaging.

### Assessment Requirement Checklist
- [x] **Backend:** Node.js + Express + MongoDB + TypeScript + Socket.IO (`backend/`)
- [x] **User CRUD** with Authentication & Authorization (RBAC: `admin` / `user`)
- [x] **Real-time events** via Socket.IO (`message:new`, `message:deleted`, `user:joined`, `user:left`, `typing:update`, `presence:update`, `stats:updated`, `room:membership-updated`)
- [x] **Chat history persisted** in MongoDB with cursor pagination
- [x] **Live total chat counts, total users, total rooms & online count**
- [x] **Frontend:** React 19 (Next.js 16 App Router) + TypeScript + Tailwind CSS 4 + shadcn/ui (`frontend/`)
- [x] **Live UI updates** synced directly into TanStack Query & Zustand
- [x] **Clean chat layout:** Sidebar + header + scrollable message list + multiline composer
- [x] **Setup & Env Templates:** `backend/.env.example`, `frontend/.env.example`, `PRD.md`, `AGENT_RULES.md`, `UI_THEME_RULES.md`, `PHASES.md`

---

## 2. Implemented Tech Stack

### Backend (`backend/`)
| Layer | Technology |
|---|---|
| Runtime & API | Node.js, Express, TypeScript (`strict: true`), **function-based controllers & services** |
| Database | MongoDB + Mongoose (database name `palm_mind` via `MONGODB_URI`, DNS SRV fallback for Atlas) |
| Real-Time | Socket.IO (`socket_manager.ts` with JWT handshake auth, multi-tab `socketCount`, Zod payload checks, deleted-user socket eviction) |
| Auth & Security | Dual JWT (`15m` access + `7d` refresh rotation with SHA-256 DB hash), `bcryptjs` (salt 12), `cookie-parser` (`httpOnly`, `sameSite: "lax"`, `secure` in prod), Helmet, strict CORS, `express-rate-limit` |
| Validation | Centralized Zod schemas in `src/shared/validators/` |
| Caching | Redis (`ioredis`) via `cache_service.ts` with graceful in-memory TTL fallback (TTL `60s` + instant write invalidation) |
| Email | Resend via `email_service.ts` with safe console link fallback when `RESEND_API_KEY` is absent |

### Frontend (`frontend/`)
| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, React Compiler) + React 19 + TypeScript (`strict: true`) |
| Design System | Tailwind CSS 4 + **shadcn/ui** (`@base-ui/react`) + `lucide-react` + `Inter` font + `next-themes` (Light & Dark Navy themes) |
| Server State | **TanStack Query** (`@tanstack/react-query`) — REST caching, infinite cursor pagination, mutation invalidation |
| Client / Realtime State | **Zustand** — `auth_store.ts` (current user) & `chat_store.ts` (presence, typing, socket status) |
| Forms & Validation | React Hook Form + Zod v4 (`@hookform/resolvers`) — login, register, rooms, user dialogs; controlled `useState` + Zod `safeParse` in `ProfileView` for React Compiler reliability |
| HTTP & Realtime | Axios (`withCredentials: true` + queued silent `401` token refresh interceptor) + `socket.io-client` |
| UX Utilities | `date-fns`, `sonner` toasts, `crypto.randomUUID()` optimistic message deduplication |

---

## 3. Feature-Wise Architecture

```text
palm mind/
├── backend/src/
│   ├── config/          # env_config, db_config, redis_config, resend_config
│   ├── features/
│   │   ├── auth/        # auth_controller, auth_service, auth_route
│   │   ├── users/       # user_model, user_controller, user_service, user_route
│   │   ├── rooms/       # room_model, room_controller, room_service, room_route
│   │   ├── messages/    # message_model, message_controller, message_service, message_route
│   │   └── stats/       # stats_controller, stats_service, stats_route
│   ├── shared/
│   │   ├── constants/   # app_constants.ts
│   │   ├── middlewares/ # auth, authorize, validate, rate_limit, error
│   │   ├── services/    # cache_service, email_service
│   │   ├── types/       # express.d.ts
│   │   ├── utils/       # app_error, async_handler, slug_util, token_util
│   │   └── validators/  # common, auth, user, room, message Zod schemas
│   ├── sockets/         # socket_manager.ts
│   ├── scripts/         # seed_database.ts (admin, member & #general)
│   ├── app.ts
│   └── server.ts
│
└── frontend/src/
    ├── app/
    │   ├── (auth)/      # /login, /register, /verify-email
    │   └── (dashboard)/ # /chat/[slug], /rooms, /admin/dashboard, /admin/users, /profile
    ├── components/
    │   ├── layout/      # AppShell (sidebar + unified sticky navbar), ThemeToggle
    │   └── ui/          # shadcn/ui components
    ├── features/
    │   ├── auth/        # auth_types, auth_schema, auth_api, auth_store, use_auth, AuthSplitLayout, LoginForm, RegisterForm, VerifyEmailCard
    │   ├── chat/        # chat_types, chat_schema, chat_api, chat_store, use_room_messages, ChatRoomView, RoomConversationSidebar, MessageItem, MessageInput, TypingIndicator
    │   ├── rooms/       # room_types, room_schema, room_api, use_rooms, CreateRoomDialog, NewDirectMessageDialog, RoomMembersDialog, RoomsDirectoryView
    │   ├── stats/       # stats_types, stats_api, use_overview_stats, LiveStatsCards, AdminDashboardView
    │   └── users/       # user_types, user_schema, user_api, use_users, UserFormDialog, DeleteUserDialog, UserTableView, ProfileView
    ├── lib/             # api_client, socket_client, format_utils, utils
    ├── providers/       # QueryProvider, ThemeProvider, SocketProvider
    └── types/           # api_types
```

---

## 4. Key Business Rules Implemented

1. **Mandatory Email Verification Before Login:**
   - Registering (`POST /api/auth/register`) creates an unverified user, sends a verification link (Resend or console log), and **does not** issue session cookies.
   - Logging in before verifying returns **`403 EMAIL_NOT_VERIFIED`**.
   - Clicking `/verify-email?token=...` marks the email verified, issues `15m` access + `7d` refresh HttpOnly cookies, and redirects to `/chat/general`.
   - Public rate-limited `POST /api/auth/resend-verification` supports resending by `{ email }`.
2. **Admin-Approved Group Room Access:**
   - **`General`** (`isDefault: true`) is open to everyone automatically.
   - **Admins** have immediate access to all group rooms without approval.
   - **Members** must click **Request to Join** on non-default group rooms and wait for an admin to **Approve / Reject** before reading or sending messages (enforced on both REST APIs and Socket.IO).
3. **1-to-1 Direct Conversations (Online & Offline Users):**
   - Any authenticated user can click any teammate (**online or offline**) under **Team Members** in the chat sidebar to open/create a private 1-to-1 DM (`roomType: "direct"`, unique sparse `directKey`).
   - DMs are excluded from the Admin Dashboard **Active Rooms** list and **Total Rooms** count.
4. **Account & Role Safety:**
   - **Email is immutable** for all users and admins (`updateUserSchema` rejects `email` via `.strict()` and UI inputs are read-only).
   - **Admins cannot delete themselves** (`400 ADMIN_CANNOT_DELETE_SELF`) and last-admin protection prevents demoting/deleting the final admin.
   - **Admins can only create Member (`user`) accounts** from User Management (`role` locked to `"user"`).
   - Deleting a user **immediately disconnects their live Socket.IO sessions** (`disconnectUserSockets`) and updates online presence live.

---

## 5. REST API Summary (`/api`)

- **Health:** `GET /health`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/verify-email`, `POST /auth/resend-verification`
- **Users:** `GET /users/directory` (all auth users), `GET /users` (admin), `POST /users` (admin — member only), `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id`
- **Rooms & DMs:** `GET /rooms`, `POST /rooms/direct`, `POST /rooms` (admin), `GET /rooms/:slug`, `POST /rooms/:slug/request-join`, `POST /rooms/:slug/leave`, `GET /rooms/:slug/members` (admin), `POST /rooms/:slug/requests/:userId/approve` (admin), `POST /rooms/:slug/requests/:userId/reject` (admin), `DELETE /rooms/:slug/members/:userId` (admin), `DELETE /rooms/:slug` (admin)
- **Messages:** `GET /rooms/:slug/messages` (cursor paginated), `POST /rooms/:slug/messages`, `DELETE /messages/:id` (owner or admin)
- **Stats:** `GET /stats/overview` (`totalUsers`, `totalMessages`, `totalRooms`, `onlineUsers`)

---

## 6. Socket.IO Events

- **Client → Server:** `room:join`, `room:leave`, `message:send`, `typing:start`, `typing:stop`
- **Server → Client:** `message:new`, `message:deleted`, `user:joined`, `user:left`, `typing:update`, `presence:update`, `stats:updated`, `room:membership-updated`, `error:event`

---

## 7. Seed Data (`npm run seed` in `backend/`)

- **Demo Admin:** `admin@palmpulse.dev` / `Admin@1234` (verified)
- **Demo Member:** `user@palmpulse.dev` / `User@1234` (verified)
- **Default Room:** `General` (`slug: "general"`, open to all) + 3 starter messages
