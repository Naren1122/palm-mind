import { Activity, MessageSquare, ShieldCheck, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { GuestOnlyRedirect } from "./GuestOnlyRedirect";

interface AuthSplitLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: MessageSquare,
    title: "Real-Time Multi-Room Chat",
    description: "Instant Socket.IO messaging with typing indicators and live join notices.",
  },
  {
    icon: Activity,
    title: "Live Workspace Analytics",
    description: "Monitor total users, total messages, and online presence as events happen.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Role-Based Access",
    description: "HttpOnly token rotation, email verification, and admin user controls.",
  },
] as const;

export function AuthSplitLayout({
  title,
  description,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2 bg-background">
      <GuestOnlyRedirect />
      {/* Left Royal Blue Brand Panel (Desktop) */}
      <aside className="hidden lg:flex flex-col justify-between bg-sidebar text-sidebar-foreground p-10 xl:p-14 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-info/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">PalmPulse</p>
            <p className="text-xs text-white/75">Team Chat & Admin Hub</p>
          </div>
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <div className="space-y-3">
            <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
              Connect your team in real time.
            </h1>
            <p className="text-sm xl:text-base text-white/80 leading-relaxed">
              A fast, secure workspace for live collaboration, message history, and
              role-based user management.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, description: itemDesc }) => (
              <li key={itemTitle} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/14 text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{itemTitle}</p>
                  <p className="text-xs text-white/75 leading-relaxed">{itemDesc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/65">
          PalmPulse Workspace &middot; Built for Palm Mind AI Assessment
        </p>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="flex flex-col min-h-screen px-4 py-8 sm:px-8">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">
              PalmPulse
            </span>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 sm:p-8 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="mb-6 space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-card-foreground">
                {title}
              </h2>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
