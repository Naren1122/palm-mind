# Implementation Phases — PalmPulse

48-hour step-by-step build checklist for **PalmPulse** (following `PRD.md` and `AGENT_RULES.md`).

---

## Backend Phases (`server/`)

### Phase 1 — Backend Foundation & Config
- [x] Initialize `server/` (`package.json`, `tsconfig.json` with `strict: true`, `.env.example`, `.gitignore`)
- [x] Create `src/config/`:
  - [x] `env_config.ts` (Zod-validated env vars, fail-fast on startup)
  - [x] `db_config.ts` (MongoDB connection + single connection pool)
  - [x] `redis_config.ts` (Redis client with graceful in-memory fallback)
  - [x] `resend_config.ts` (Resend client with console fallback)
- [x] Create `src/shared/`:
  - [x] `utils/app_error.ts` (`AppError` class)
  - [x] `utils/async_handler.ts` (Express async error wrapper)
  - [x] `utils/slug_util.ts` (URL-friendly slug generator)
  - [x] `middlewares/error_middleware.ts` (centralized error handler, standardized JSON)
  - [x] `services/cache_service.ts` (unified Redis / in-memory TTL cache wrapper)
  - [x] `services/email_service.ts` (non-blocking verification & welcome emails)
- [x] Create `src/app.ts` & `src/server.ts` with `helmet`, `cors` (`credentials: true`), `cookie-parser`, `express.json({ limit: "1mb" })`, and `GET /api/health`
- **Done when:** `npm run dev` starts cleanly and `GET /api/health` returns `200 OK` even when Redis is offline.

### Phase 2 — Auth Feature (`features/auth/`)
- [x] Create `features/users/user_model.ts` (unique `email` index, `role` index, `createdAt` index, `password` `select: false`)
- [x] Create `shared/middlewares/`:
  - [x] `auth_middleware.ts` (verify JWT from HttpOnly cookie or `Bearer` header)
  - [x] `authorize_middleware.ts` (RBAC guard: `admin` / `user`)
  - [x] `validate_middleware.ts` (Zod request validator for `body`/`query`/`params`)
  - [x] `rate_limit_middleware.ts` (rate limits for auth & messaging)
- [x] Create `features/auth/`:
  - [x] `auth_validator.ts` (Zod schemas)
  - [x] `auth_service.ts` (function-based auth service with token rotation & DB revoke)
  - [x] `auth_controller.ts` (function-based auth controller)
  - [x] `auth_route.ts` (`register`, `login`, `refresh`, `logout`, `me`, `verify-email`, `resend-verification`)
- **Done when:** Register → Verify Email (Resend or console link) → Login → Access Token (15m) + Refresh Token Rotation (7d) → `/me` → Logout work end-to-end with safe DTOs (no password/token leaked).

### Phase 3 — User CRUD & RBAC (`features/users/`)
- [x] Create `features/users/`:
  - [x] `shared/validators/user_validator.ts` (Zod schemas for create, update, query filters)
  - [x] `user_service.ts` (function-based service — search, filter, pagination, last-admin protection, cache invalidation)
  - [x] `user_controller.ts` (function-based controller with admin-or-self guard)
  - [x] `user_route.ts` (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`)
- **Done when:** Admin can perform full CRUD on users; regular user can only view/edit/delete their own profile and gets `403` for admin/other-user routes.

### Phase 4 — Rooms, Messages & Stats (`features/rooms/`, `messages/`, `stats/`)
- [x] Create `features/rooms/`:
  - [x] `room_model.ts` (unique `slug`)
  - [x] `shared/validators/room_validator.ts`, `room_service.ts` (`$group` aggregation for message counts — no N+1!), `room_controller.ts`, `room_route.ts`
- [x] Create `features/messages/`:
  - [x] `message_model.ts` (compound indexes `{ roomSlug: 1, createdAt: -1 }`, `{ room: 1, createdAt: -1 }`, denormalized `senderName` & `roomSlug`, optional `clientTempId` UUID)
  - [x] `shared/validators/message_validator.ts`, `message_service.ts` (cursor pagination, `.lean()`, cache invalidation), `message_controller.ts`, `message_route.ts`
- [x] Create `features/stats/`:
  - [x] `stats_service.ts` (`Promise.all` parallel counts + Redis cache with TTL 60s)
  - [x] `stats_controller.ts`, `stats_route.ts`
- [x] Create `src/scripts/seed_database.ts` (default rooms: `general`, `engineering`, `ai-lab`, `support` + demo admin & user accounts)
- **Done when:** Seed script populates DB, rooms resolve by slug, cursor pagination works, and cached `/api/stats/overview` returns live counts.

### Phase 5 — Socket.IO Real-Time Engine (`sockets/socket_manager.ts`)
- [x] Create function-based `socket_manager.ts` with JWT handshake auth (`io.use()`)
- [x] Validate all incoming socket payloads with Zod
- [x] Client → Server events: `room:join`, `room:leave`, `message:send`, `typing:start`, `typing:stop`
- [x] Server → Client events: `message:new`, `message:deleted`, `user:joined`, `user:left`, `typing:update`, `presence:update`, `stats:updated`, `error:event`
- [x] Use room-scoped broadcasts (`io.to(slug).emit`), clean up presence/typing maps on `disconnect`
- [x] Wire graceful shutdown (`SIGINT` / `SIGTERM`) in `server.ts`
- **Done when:** Two socket clients receive live messages, join/leave notices, typing updates, presence updates, and live stats counts.

---

## Frontend Phases (`client/`)

### Phase 6 — Frontend Foundation (Next.js + shadcn/ui)
- [x] Initialize Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + **shadcn/ui**
- [x] Install dependencies: `@tanstack/react-query`, `zustand`, `react-hook-form`, `zod`, `@hookform/resolvers`, `axios`, `socket.io-client`, `date-fns`, `next-themes`, `sonner`, `lucide-react`
- [x] Create `src/lib/`: `api_client.ts` (Axios with `withCredentials` & silent 401 refresh queue), `socket_client.ts`, `utils.ts`
- [x] Create `src/providers/`: `QueryProvider.tsx`, `ThemeProvider.tsx` (`SocketProvider.tsx` wired in Phase 8)
- [x] Create `.env.example` and base root layout with theme support & `Toaster`
- **Done when:** App starts cleanly, dark/light mode toggles, and API client reaches backend `/api/health`.

### Phase 7 — Auth UI (`features/auth/`)
- [x] Create `auth_types.ts`, `auth_schema.ts` (Zod v4 email/password rules), `auth_api.ts`, `auth_store.ts` (Zustand), `use_auth.ts`
- [x] Create components: `AuthSplitLayout.tsx` (Royal Blue theme), `LoginForm.tsx`, `RegisterForm.tsx`, `VerifyEmailCard.tsx` (RHF + Zod + double-submit protection)
- [x] Create App Router pages: `/login`, `/register`, `/verify-email`
- [ ] Guard dashboard routes (redirect unauthenticated users to `/login` — wired in Phase 8 layout)
- **Done when:** Register → Verify Email → Login → Logout works smoothly with inline validation errors & toasts.

### Phase 8 — Real-Time Chat Workspace (`features/chat/`, `rooms/`, `stats/`)
- [ ] Create `src/features/rooms/` (`room_types.ts`, `room_schema.ts`, `room_api.ts`, `use_rooms.ts`, `RoomSidebar.tsx`, `CreateRoomDialog.tsx`)
- [ ] Create `src/features/stats/` (`stats_types.ts`, `stats_api.ts`, `use_overview_stats.ts`, `LiveStatsCards.tsx`)
- [ ] Create `src/features/chat/` (`chat_types.ts`, `chat_schema.ts`, `chat_api.ts`, `chat_store.ts`, `use_room_messages.ts`)
- [ ] Create chat components: `ChatRoomView.tsx`, `MessageList.tsx` (cursor "Load older" + all 4 UI states), `MessageItem.tsx` (`React.memo`), `MessageInput.tsx` (Enter send, Shift+Enter newline, optimistic UI with `crypto.randomUUID()`), `TypingIndicator.tsx` (debounced), `OnlineUsersList.tsx`
- [ ] Create dashboard layout (`Sidebar` + `Header` + `ThemeToggle` + `UserMenu`) and pages `/chat` (redirect to `/chat/general`) and `/chat/[slug]`
- [ ] Connect Socket.IO events in `SocketProvider` with proper `socket.off` cleanup
- **Done when:** Two browser tabs sync live messages, join/leave notices & toasts, typing dots, online users, and live Total Users/Messages counters.

### Phase 9 — Admin Users & Profile (`features/users/`)
- [ ] Create `user_types.ts`, `user_schema.ts`, `user_api.ts`, `use_users.ts` (TanStack Query CRUD + cache invalidation)
- [ ] Create components: `UserTable.tsx` (debounced search, role filter, pagination), `UserFormDialog.tsx` (RHF + Zod), `DeleteUserDialog.tsx`, `ProfileCard.tsx`
- [ ] Create pages: `/admin/users` (admin-only, redirects non-admins) and `/profile` (self update/delete + verification badge & resend button)
- **Done when:** Admin performs full user CRUD; non-admin cannot access `/admin/users`; self profile updates cleanly.

---

## Final Phase

### Phase 10 — Polish, Verification & README
- [ ] Verify all 4 UI states (loading skeleton, error, empty, success) & mobile responsiveness
- [ ] Run TypeScript checks (`npx tsc --noEmit`) and production builds (`npm run build`) for both `server/` and `client/`
- [ ] Remove unused imports, dead code, and stray logs; verify `.env.example` & `.gitignore`
- [ ] Write comprehensive `README.md`:
  - [ ] Project overview & standout features
  - [ ] Architecture & feature-wise folder structure
  - [ ] Exact local setup steps (no Docker required) & demo seed credentials
  - [ ] Environment variables guide (Redis & Resend optional fallbacks explained)
  - [ ] REST API table & Socket.IO events reference
  - [ ] Performance, caching & DB optimization highlights
- **Done when:** A reviewer can clone, configure `.env` from `.env.example`, seed, and run both apps with zero errors.
