# Agent Engineering Rules — PalmPulse

These rules are **mandatory** for all code generated or edited in this repository (both `backend/` and `client/`).

---

## 1. Architecture & File Structure

- Follow the **feature-wise** folder structure defined in `PRD.md`.
- **Backend (`backend/src/features/<feature>/`):** `snake_case` files with role suffix (`auth_controller.ts`, `auth_service.ts`, `auth_route.ts`, `auth_validator.ts`, `user_model.ts`).
- **Frontend (`client/src/features/<feature>/`):** `snake_case` modules (`chat_api.ts`, `chat_schema.ts`, `chat_store.ts`, `use_room_messages.ts`) and `PascalCase` React components (`MessageList.tsx`, `LoginForm.tsx`).
- **Naming Conventions:**
  - Error classes: `PascalCase` (`AppError`)
  - Functions / handlers / methods: `camelCase` verb-first (`registerUser()`, `getRoomBySlug()`, `invalidateStatsCache()`)
  - React Hooks: `camelCase` starting with `use` (`useAuth`, `useRoomMessages`, `useOverviewStats`)
  - Types / Interfaces: `PascalCase` (`UserDTO`, `RoomDTO`, `MessageDTO`, `ApiResponse<T>`)
  - Constants / Env keys: `UPPER_SNAKE_CASE` (`STATS_CACHE_KEY`, `USER_ROLES`, `DEFAULT_ROOMS`)
  - Socket events: `resource:action` (`message:send`, `message:new`, `user:joined`, `stats:updated`)

---

## 2. Core Code Rules (Backend & Frontend)

- **Strict TypeScript — Zero `any`:** Never use `any`. Enable `"strict": true`. Use `unknown` with type guards or Zod inference (`z.infer<typeof schema>`) for untrusted data.
- **DRY (Don't Repeat Yourself) — Pragmatically:** Reuse shared logic via helpers, services, or custom hooks. Do not over-abstract simple one-off code.
- **Single Responsibility Principle (SRP):** Each class, function, and component must do one clear job. Split large files (>250 lines) into focused units.
- **Single Source of Truth (No Accidental Data Duplication):**
  - Backend: Only denormalize intentionally for read performance (e.g., `senderName`, `roomSlug` on `Message`), and document *why*.
  - Frontend: Never duplicate TanStack Query server data into Zustand.
- **Validate at Every Boundary:** Validate API `body`, `query`, `params`, environment variables, form inputs, and Socket.IO event payloads with **Zod**.
- **No Magic Values:** Extract repeated strings, roles, cache keys, TTLs, and limits into named constants.
- **Meaningful Error Handling:** Never swallow errors (`catch {}`). Always handle, log safely (no secrets/passwords/tokens), and return clear messages. Never leak stack traces in production.
- **No Dead Code:** Remove unused imports, commented-out code, and stray `console.log` statements.
- **Comments Explain *Why*, Not *What*:** Keep code self-documenting; add brief comments only for non-obvious decisions (e.g., why Redis falls back to memory, why `clientTempId` deduplicates optimistic messages).

---

## 3. Backend Rules (`backend/`)

- **Function-Based Controllers & Layered Separation:**
  - `Route` → applies middlewares (`auth`, `authorize`, `validate`, `rateLimit`) and wraps handlers with `asyncHandler`.
  - `Controller` (thin named `async` functions) → parses request, calls service, sends standardized response. **No DB queries inside controllers.**
  - `Service` (fat named `async` functions) → business logic, cache handling, DB calls.
  - `Model` → Mongoose schema, indexes, and hooks only.
- **Never Trust the Client:** Never accept `role`, `senderId`, `isEmailVerified`, or timestamps from request bodies on public/self routes; derive identity/authorization from verified JWT (`req.user`).
- **Always Return Safe DTOs:** Never expose `password`, `verificationToken`, `verificationTokenExpires`, or `__v` in API/socket responses (`select: false` + explicit mapping).
- **Standardized API Response Format:**
  ```json
  { "success": true, "message": "...", "data": {} }
  ```
- **Correct HTTP Status Codes:** `200` OK, `201` Created, `400` Bad Request, `401` Unauthorized, `403` Forbidden, `404` Not Found, `409` Conflict, `422` Validation Error, `429` Too Many Requests, `500` Internal Server Error.
- **Error Handling Pattern:** Wrap async route handlers with `asyncHandler` and throw `AppError` (handled centrally by `error_middleware.ts`). No repetitive `try/catch` inside controllers.
- **Security Hardening:**
  - Use `helmet()`, strict CORS (`CLIENT_URL` + `credentials: true`), `cookie-parser` (`httpOnly`, `sameSite`, `secure` in production), and `express-rate-limit` on auth & messaging routes.
  - Hash passwords with `bcryptjs` (salt rounds ≥ 10).
  - Prevent NoSQL injection by strictly validating all inputs with Zod (no raw `req.body` / `req.query` spread into Mongo queries).
  - Limit JSON payload size (`express.json({ limit: "1mb" })`).
- **Environment Fail-Fast:** Validate all env vars with Zod in `env_config.ts` on startup.
- **UTC Everywhere:** Store and transmit timestamps in UTC ISO format; let the frontend format for the user's locale.
- **Race Condition Safety:** Guard sensitive mutations (e.g., prevent deleting/demoting the last admin account).
- **Graceful Resilience & Shutdown:**
  - Redis is optional: fall back cleanly to an in-memory TTL cache if unreachable.
  - Resend is optional: log verification links safely to console if `RESEND_API_KEY` is missing.
  - Handle `SIGINT`/`SIGTERM` by closing HTTP, Socket.IO, Redis, and MongoDB connections cleanly.
- **Socket.IO Hygiene:**
  - Authenticate handshakes via `io.use()` (JWT cookie or `auth.token`).
  - Validate every incoming socket payload with Zod.
  - Scope broadcasts to rooms (`io.to(slug).emit(...)`), never spam `io.emit` unnecessarily.
  - Clean up online presence and typing maps on `disconnect`.
  - Send minimal DTO payloads only.

---

## 4. Database Optimization Rules (MongoDB / Mongoose)

- **Avoid N+1 Queries:**
  - Never run `await Model.find...` or `await Model.countDocuments(...)` inside a `for`/`map` loop.
  - Use aggregation pipelines (`$group`, `$lookup`) for per-room counts and grouped stats.
  - Use `$in` batch queries (or Mongoose `.populate()`, which batches with `$in`) when resolving references.
  - Use intentional denormalization (`senderName`, `roomSlug` in `Message`) for hot read paths like chat history.
- **Index All Query & Sort Fields:**
  - `User`: unique `{ email: 1 }`, `{ role: 1 }`, `{ createdAt: -1 }`.
  - `Room`: unique `{ slug: 1 }`.
  - `Message`: `{ room: 1, createdAt: -1 }`, `{ roomSlug: 1, createdAt: -1 }`, `{ sender: 1 }`.
- **Use `.lean()` for Read-Only Queries:** Skip Mongoose document hydration overhead on read endpoints.
- **Use Field Projections (`.select()`):** Fetch only fields needed for the response/DTO.
- **Cursor Pagination Over `skip()`:** Paginate chat history via `createdAt < cursor` (capped `limit <= 50`). Never use large `skip()` on growing collections.
- **Parallel Independent Queries:** Use `Promise.all([...])` for independent queries (e.g., `stats_service.ts` counting users, messages, and rooms simultaneously).
- **Idempotency & Uniqueness:** Enforce unique constraints at the DB level (`email`, `slug`) and support optional `clientTempId` UUID on messages to prevent optimistic duplicates.
- **Single Connection Pool:** Reuse the single Mongoose connection created at startup; never reconnect per request.

---

## 5. Caching Strategy (Redis + Fallback)

- Always set an explicit **TTL** on cached keys (no infinite cache entries).
- Cache hot, read-heavy endpoints:
  - `stats:overview` (TTL: 60s)
  - Room list / counts (TTL: 60s)
- **Invalidate immediately on writes:** Clear `stats:overview` whenever a user or message is created/deleted, or a room is created/deleted.
- **Never crash on cache failure:** Wrap Redis calls in `CacheService` with automatic fallback to in-memory `Map` TTL cache.

---

## 6. Frontend Rules (`client/` — Next.js + TS + Tailwind + shadcn/ui)

- **Follow `UI_THEME_RULES.md` on every page** (Royal Blue `#0047AB` sidebar, white active pill tab, soft `#F3F5F9` canvas, white `rounded-2xl` cards, semantic cyan/green/amber/red status pills, full Light + Dark mode support).

- **State Separation:**
  - Server / API state (`users`, `rooms`, `messages`, `stats`) → **TanStack Query**
  - Lightweight client / realtime state (`auth user`, `onlineUsers`, `typingUsers`, `activeRoom`) → **Zustand**
  - Form state & validation → **React Hook Form + Zod**
- **Thin Route Pages:** Keep `app/**/page.tsx` minimal; compose UI from `features/<feature>/components/`.
- **Client vs Server Components:** Put `"use client"` only on interactive leaf components, not unnecessary top-level layouts.
- **Handle All 4 UI States:** Every data view must handle **Loading** (skeleton), **Error** (clear message + retry), **Empty**, and **Success** states.
- **Cleanup Listeners & Effects:** Always remove Socket.IO listeners (`socket.off(...)`) in `useEffect` cleanup to prevent duplicate handlers and memory leaks.
- **Double-Submit Protection:** Disable submit/send buttons while `isSubmitting` / `isPending`.
- **Optimistic UI with Rollback:** Render sent messages immediately with `crypto.randomUUID()` as `clientTempId`; deduplicate on `message:new` echo and rollback + toast on failure.
- **Avoid `useEffect` Abuse:** Compute derived state directly during render (or `useMemo` only if expensive) instead of syncing via `useEffect` + `useState`.
- **Hydration & Layout Shift Safety:** Avoid server/client timestamp mismatches (format relative timestamps client-side) and keep skeleton dimensions stable.
- **Security & Accessibility:**
  - Never use `dangerouslySetInnerHTML` for user-generated chat content.
  - Provide `aria-label` on icon-only buttons and full keyboard support (`Enter` to send, `Shift+Enter` for newline).
  - Never expose private secrets in `NEXT_PUBLIC_*` env vars.
- **Auth Guarding:** Redirect unauthenticated users to `/login`; clear stale auth state on `401` responses.

---

## 7. Frontend Performance Optimization

- **Prevent Unnecessary Re-renders:**
  - Wrap repeated rows (`MessageItem`) in `React.memo`.
  - Always use **Zustand selectors** (`useChatStore((s) => s.onlineUsers)`) — never subscribe to the whole store.
  - Use `useCallback` for callbacks passed to memoized children.
- **Debounce High-Frequency Events:**
  - Debounce search inputs (`300ms`) and typing events (`typing:start` / `typing:stop`).
- **Query Caching:** Configure sensible `staleTime` in TanStack Query and update caches directly on Socket events (`setQueryData` / `invalidateQueries`).
- **Code Splitting:** Lazy-load heavy non-critical dialogs/tables with `next/dynamic` when appropriate.
- **Assets & Fonts:** Use `next/font` and `next/image` (where images are used) to minimize CLS and improve LCP.
- **Non-Blocking Backend Work:** Do not block auth HTTP responses waiting on third-party email delivery (fire-and-forget Resend call with safe error logging).

---

## 8. Git & Delivery Hygiene

- Keep `.env` files out of git; keep `.env.example` files accurate and complete for both `server/` and `client/`.
- Never commit secrets, `node_modules`, `.next`, or `dist`.
- Write concise, meaningful commit messages (`feat(auth): ...`, `feat(chat): ...`, `fix(users): ...`).
