import {
  ArrowRight,
  CheckCircle2,
  Database,
  Lock,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GuestOnlyRedirect } from "@/features/auth/components/GuestOnlyRedirect";

export const metadata: Metadata = {
  title: "PalmPulse — Real-Time Team Chat & Admin Hub",
  description:
    "Modern enterprise team communication platform with real-time Socket.IO messaging, admin-approved channels, 1-to-1 DMs, and role-based user management.",
};

const FEATURES = [
  {
    icon: MessagesSquare,
    title: "Real-Time Channels",
    description:
      "Instant Socket.IO messaging with typing indicators, live join/leave events, and cursor-paginated MongoDB history.",
    iconClass: "bg-primary-light text-primary",
  },
  {
    icon: MessageCircle,
    title: "1-to-1 Direct Messages",
    description:
      "Message any teammate — online or offline — directly from the sidebar. Every conversation persists safely in MongoDB.",
    iconClass: "bg-info/12 text-info",
  },
  {
    icon: Lock,
    title: "Admin-Approved Rooms",
    description:
      "Keep General open to everyone while protecting private team rooms with request, approve, and reject workflows.",
    iconClass: "bg-warning/15 text-warning",
  },
  {
    icon: Users,
    title: "Role-Based User CRUD",
    description:
      "Full admin user management with debounced search, role filters, pagination, and immutable email protection.",
    iconClass: "bg-success/12 text-success",
  },
  {
    icon: ShieldCheck,
    title: "Dual-Token Auth & Verification",
    description:
      "15-minute access & 7-day rotating refresh HttpOnly cookies, mandatory email verification via Resend, and rate limiting.",
    iconClass: "bg-primary-light text-primary",
  },
  {
    icon: Database,
    title: "Redis Caching & Fallbacks",
    description:
      "High-speed caching for stats and rooms with automatic in-memory TTL fallback so the app runs cleanly anywhere.",
    iconClass: "bg-info/12 text-info",
  },
] as const;

const TECH_STACK = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Tailwind CSS 4",
  "shadcn/ui",
  "TanStack Query",
  "Zustand",
  "Node.js",
  "Express",
  "MongoDB",
  "Socket.IO",
  "Redis",
  "Zod",
  "Resend",
] as const;

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <GuestOnlyRedirect />
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 h-16 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-primary-foreground shadow-xs">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">
              PalmPulse
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-text-secondary"
          >
            <a
              href="#features"
              className="hover:text-primary transition-colors"
            >
              Features
            </a>
            <a href="#preview" className="hover:text-primary transition-colors">
              Workspace
            </a>
            <a href="#stack" className="hover:text-primary transition-colors">
              Tech Stack
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login">
              <Button
                variant="ghost"
                size="sm"
                className="h-9 rounded-[9px] text-sm font-medium"
              >
                Sign in
              </Button>
            </Link>
            <Link href="/register">
              <Button
                size="sm"
                className="h-9 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover font-medium px-4"
              >
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-96 max-w-4xl rounded-full bg-primary/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center space-y-6">
              <Badge
                variant="secondary"
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-light px-3.5 py-1 text-xs font-medium text-primary"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Real-Time Team Communication Platform
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.08] text-foreground">
                Team chat built for{" "}
                <span className="text-primary">speed, security,</span> and
                control.
              </h1>

              <p className="mx-auto max-w-2xl text-base sm:text-lg text-text-secondary leading-relaxed">
                PalmPulse brings real-time group channels, private 1-to-1 direct
                messages, admin-approved access control, and live workspace
                metrics into one clean SaaS workspace.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link href="/register" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto h-11 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover px-6 font-medium shadow-sm"
                  >
                    Create Free Account
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto h-11 rounded-[9px] bg-card px-6 font-medium"
                  >
                    Sign in to Workspace
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  Verified email auth
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  Socket.IO live presence
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  Light &amp; Dark mode
                </span>
              </div>
            </div>

            {/* Interactive Workspace Preview */}
            <div
              id="preview"
              className="mx-auto mt-14 max-w-5xl rounded-2xl border border-border bg-card shadow-[0_20px_50px_rgba(7,80,181,0.08)] overflow-hidden"
            >
              <div className="flex h-10 items-center gap-2 border-b border-border bg-surface-secondary/70 px-4">
                <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
                <span className="ml-3 text-[11px] font-medium text-text-muted">
                  app.palmpulse.dev / chat / general
                </span>
              </div>

              <div className="grid md:grid-cols-12 min-h-[300px]">
                {/* Mini Left Sidebar */}
                <div className="hidden md:flex md:col-span-3 flex-col border-r border-border bg-card p-3 space-y-4">
                  <div className="flex items-center gap-2 px-1">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Zap className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-sm font-bold">PalmPulse</span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2 rounded-lg bg-primary-light px-2.5 py-2 font-semibold text-primary">
                      <MessagesSquare className="h-3.5 w-3.5" />
                      General
                    </div>
                    <div className="flex items-center justify-between rounded-lg px-2.5 py-2 text-text-secondary">
                      <span className="flex items-center gap-2">
                        <Lock className="h-3.5 w-3.5" />
                        Engineering
                      </span>
                      <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning">
                        1
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2 border-t border-border">
                    <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                      Team Members
                    </p>
                    {[
                      { name: "Aarav Shrestha", initials: "AS", online: true },
                      { name: "Anjali Rai", initials: "AR", online: true },
                      { name: "Sita Gurung", initials: "SG", online: false },
                    ].map((member) => (
                      <div
                        key={member.name}
                        className="flex items-center gap-2 px-1 text-xs"
                      >
                        <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary-light text-[9px] font-bold text-primary">
                          {member.initials}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-card ${
                              member.online ? "bg-success" : "bg-text-muted/60"
                            }`}
                          />
                        </div>
                        <span className="truncate text-foreground">
                          {member.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mini Chat Area */}
                <div className="md:col-span-9 flex flex-col justify-between bg-background p-4 sm:p-6">
                  <div className="space-y-4">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-bold text-primary">
                        AS
                      </div>
                      <div className="space-y-1">
                        <p className="text-[11px] text-text-secondary">
                          Aarav Shrestha &middot; 2:14 PM
                        </p>
                        <div className="rounded-2xl rounded-bl-sm border border-border bg-surface-secondary px-3.5 py-2 text-sm text-foreground">
                          Just shipped the Redis fallback and dual-token refresh
                          rotation!
                        </div>
                      </div>
                    </div>

                    <div className="flex items-end justify-end gap-2.5">
                      <div className="space-y-1 text-right">
                        <p className="text-[11px] text-text-secondary">
                          You &middot; 2:15 PM
                        </p>
                        <div className="rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground shadow-xs">
                          Awesome! Live presence and room approvals look super
                          smooth.
                        </div>
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                        PM
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-1 text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1">
                        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-primary" />
                        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-primary" />
                        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-primary" />
                      </span>
                      <span>Anjali Rai is typing...</span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-text-muted">
                    <span className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-primary" />
                      Write a message in General...
                    </span>
                    <span className="rounded-lg bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                      Send
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-2xl text-center space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Core Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Everything modern teams need to collaborate securely
            </h2>
            <p className="text-sm sm:text-base text-text-secondary">
              Engineered with strict TypeScript, layered API architecture, and
              real-time performance optimizations.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description, iconClass }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-card p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors hover:border-primary/30"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${iconClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Tech Stack Strip */}
        <section id="stack" className="border-y border-border bg-card/60">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 text-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Powered by Production Technologies
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {TECH_STACK.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-xs"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom Royal Blue CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 sm:px-12 sm:py-16 text-center text-primary-foreground shadow-sm">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-info/25 blur-3xl"
            />
            <div className="relative z-10 mx-auto max-w-2xl space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to jump into PalmPulse?
              </h2>
              <p className="text-sm sm:text-base text-white/80">
                Create an account, verify your email, and start chatting in real
                time with live workspace analytics.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link href="/register" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto h-11 rounded-[9px] bg-white text-primary hover:bg-primary-light px-6 font-semibold"
                  >
                    Create Account
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto h-11 rounded-[9px] border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white px-6 font-medium"
                  >
                    Sign in
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-4 py-6 sm:px-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Zap className="h-3.5 w-3.5" />
            </div>
            PalmPulse
          </div>
          <p>
            Built with Next.js, Express, MongoDB &amp; Socket.IO &middot; Palm
            Mind AI Assessment
          </p>
        </div>
      </footer>
    </div>
  );
}
