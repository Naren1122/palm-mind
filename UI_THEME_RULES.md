# UI Theme Rules — PalmPulse (Royal Blue Dashboard Theme)

All frontend pages (`/login`, `/register`, `/verify-email`, `/chat/[slug]`, `/admin/users`, `/profile`) **must** strictly follow these visual rules to maintain one cohesive, polished SaaS identity.

---

## 1. Color Palette (Source of Truth — `frontend/src/app/globals.css`)

### Light Mode (Default — Matches Reference UI)
| Token | Hex | Usage |
|---|---|---|
| **Sidebar Blue (Primary Brand)** | `#0047AB` | Left navigation sidebar, primary buttons, active icons, focus rings, brand marks |
| **Sidebar Blue Hover** | `#003A8C` | Primary button hover, subtle brand emphasis |
| **Main Canvas Background** | `#F3F5F9` | Dashboard outer workspace background behind cards |
| **Card Surface** | `#FFFFFF` | Cards, chat panel, modals, tables, auth cards |
| **Soft Input / Search Fill** | `#EDF0F5` | Topbar search bar, subtle pill inputs |
| **Border Subtle** | `#E6EAF2` | Card borders, table row dividers, header separator |
| **Primary Text** | `#0F172A` | Headings, KPI numbers, message text, table data |
| **Muted Text** | `#64748B` | Subtitles, timestamps, placeholders, secondary labels |
| **Cyan Accent (Info)** | `#00B4D8` | Secondary accent, room/open badges, typing/info bars |
| **Success Green** | `#16C75A` | Online dot, verified email badge, positive trend pills |
| **Warning Amber** | `#F59E0B` | Unverified badge, pending status, notification count (`#FACC15`) |
| **Danger Red** | `#E53935` | Delete actions, validation errors, negative pills |

### Dark Mode (Cohesive Navy Variant)
- Main canvas: `#0B1220`
- Card surface: `#111A2E`
- Sidebar: `#072B6B` (deep royal blue)
- Borders: `rgba(255, 255, 255, 0.08)`
- Primary accent: `#3B82F6` / `#0052CC`

---

## 2. Layout & Shell Rules

### Dashboard Pages (`/chat/[slug]`, `/admin/users`, `/profile`)
- **Outer Shell:** Full-height flex layout with a solid **Royal Blue (`#0047AB`) left sidebar** (`w-64` on desktop, collapsible drawer on mobile).
- **Main Area:** Soft cool background (`#F3F5F9`), `rounded-tl-3xl` on desktop where it meets the blue sidebar so the layout feels modern and airy.
- **Active Sidebar Navigation Item:** Signature **white rounded pill tab** (`bg-white text-[#0047AB] font-semibold rounded-l-full` extending cleanly toward the right edge of the sidebar).
- **Inactive Sidebar Items:** Crisp white/translucent text (`text-white/85 hover:bg-white/10 hover:text-white rounded-l-full`).
- **Top Header Bar:** Clean white bar (`h-16`) with:
  - Left: menu toggle (mobile) + bold page title (`text-lg font-semibold`).
  - Center/Middle: soft rounded search bar (`bg-[#EDF0F5] rounded-lg`) where relevant.
  - Right: live notification/online indicator, `ThemeToggle`, user avatar + **Name** + subtle **Role** label.

### Auth Pages (`/login`, `/register`, `/verify-email`)
- Split-screen layout on desktop (`lg:grid-cols-2`):
  - **Left Panel:** Solid Royal Blue (`#0047AB`) brand panel with PalmPulse logo, tagline, and 3 crisp feature highlights (white text).
  - **Right Panel:** Soft cool background (`#F3F5F9`) centering a crisp white `rounded-2xl` card with subtle border/shadow.
- Mobile: Clean centered white card on `#F3F5F9` with Royal Blue PalmPulse header mark.

---

## 3. Component Styling Rules

- **Cards:** `bg-card rounded-2xl border border-border shadow-[0_2px_12px_rgba(15,23,42,0.04)]`.
- **Stat / KPI Cards:**
  - Icon at top with matching semantic accent color (`#0047AB`, `#00B4D8`, `#16C75A`, `#F59E0B`).
  - Large bold metric number (`text-2xl font-bold tabular-nums`).
  - Thin colored bottom accent bar (`h-[3px]`) matching the card's semantic color.
- **Buttons:**
  - Primary: `bg-primary text-primary-foreground hover:bg-[#003A8C] rounded-lg font-medium`.
  - Secondary/Outline: clean white background with subtle border.
  - Destructive: soft red or solid red only for confirm actions.
- **Status Badges / Pills:** Always `rounded-full` with crisp semantic tint:
  - Online / Verified / Active → green (`#16C75A`)
  - Open / Room / Info → cyan (`#00B4D8`)
  - Pending / Unverified → amber (`#F59E0B`)
  - Admin Role → royal blue (`#0047AB`)
- **Tables (Admin Users):** Clean white card container, uppercase/muted header row, generous row padding, hairline dividers (`border-b border-border`), pill status badges, icon actions.
- **Chat Messages:**
  - Own message bubble: soft royal blue (`bg-[#0047AB] text-white rounded-2xl rounded-br-sm`).
  - Other users' bubble: crisp soft surface (`bg-[#F1F5F9] dark:bg-muted text-foreground rounded-2xl rounded-bl-sm`).
  - System join/leave notice: centered muted pill (`text-xs text-muted-foreground bg-muted/60 rounded-full px-3 py-1`).
  - Avatar: shadcn `Avatar` with initials fallback (`#0047AB` or semantic tint).
- **Spacing & Typography:**
  - Font: `Geist` (`font-sans`).
  - Generous whitespace — never cram cards edge-to-edge (`gap-4` / `gap-6`, `p-4` / `p-6`).
  - All numeric counters use `tabular-nums` so live Socket.IO updates never cause layout jitter.
  - Use subtle `transition-colors` / `transition-all duration-150` on interactive controls.

---

## 4. Consistency Checklist (Before Finishing Any Page)
- [ ] Uses CSS semantic tokens (`bg-background`, `bg-card`, `bg-primary`, `bg-sidebar`, `text-muted-foreground`) instead of random hex colors.
- [ ] Looks clean in **both Light Mode and Dark Mode**.
- [ ] Responsive on desktop (`1280px+`), tablet, and mobile (`375px`).
- [ ] Includes Loading (skeleton), Error, Empty, and Success states.
