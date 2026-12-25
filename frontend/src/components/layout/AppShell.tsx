"use client";

import {
  ArrowRight,
  Hash,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  UserCircle,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { authApi } from "@/features/auth/auth_api";
import { useAuthStore } from "@/features/auth/auth_store";
import { useAuth } from "@/features/auth/use_auth";
import { useChatStore } from "@/features/chat/chat_store";
import { CreateRoomDialog } from "@/features/rooms/components/CreateRoomDialog";
import { CreateUserDialog } from "@/features/users/components/UserFormDialog";
import { getInitials } from "@/lib/format_utils";
import { SocketProvider } from "@/providers/SocketProvider";

interface AppShellProps {
  children: ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof MessageSquare;
  matchPrefix: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Chat",
    href: "/chat/general",
    matchPrefix: "/chat",
    icon: MessageSquare,
  },
  {
    label: "Rooms",
    href: "/rooms",
    matchPrefix: "/rooms",
    icon: Hash,
  },
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    matchPrefix: "/admin/dashboard",
    icon: LayoutDashboard,
    adminOnly: true,
  },
  {
    label: "Users",
    href: "/admin/users",
    matchPrefix: "/admin/users",
    icon: Users,
    adminOnly: true,
  },
  {
    label: "Profile",
    href: "/profile",
    matchPrefix: "/profile",
    icon: UserCircle,
  },
];

function getNavbarMeta(pathname: string): {
  title: string;
  subtitle: string;
  section: "chat" | "rooms" | "dashboard" | "users" | "profile";
} {
  if (pathname.startsWith("/admin/dashboard")) {
    return {
      title: "Admin Dashboard",
      subtitle: "Real-time overview of users, messages, rooms & sessions",
      section: "dashboard",
    };
  }

  if (pathname.startsWith("/admin/users")) {
    return {
      title: "User Management",
      subtitle: "Create, edit roles, and manage PalmPulse accounts",
      section: "users",
    };
  }

  if (pathname.startsWith("/rooms")) {
    return {
      title: "Workspace Rooms",
      subtitle: "General is open to all. Other channels require approval.",
      section: "rooms",
    };
  }

  if (pathname.startsWith("/profile")) {
    return {
      title: "Profile Settings",
      subtitle: "Manage your identity, verification status & security",
      section: "profile",
    };
  }

  return {
    title: "Conversations",
    subtitle: "Real-time channels & team messaging",
    section: "chat",
  };
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const setUser = useAuthStore((state) => state.setUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const isSocketConnected = useChatStore((state) => state.isSocketConnected);
  const { logoutMutation } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      if (user) {
        return;
      }

      try {
        const currentUser = await authApi.getMe();
        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          clearAuth();
          router.replace("/login");
        }
      }
    }

    void hydrateSession();

    return () => {
      active = false;
    };
  }, [clearAuth, router, setUser, user]);

  if (!isInitialized || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Zap className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Loading PalmPulse...
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "admin";
  const navbarMeta = getNavbarMeta(pathname);
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || isAdmin
  );

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 px-5 border-b border-border">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground shadow-xs">
          <Zap className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[15px] font-bold tracking-tight text-foreground truncate">
            PalmPulse
          </p>
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSocketConnected ? "bg-success" : "bg-text-muted"
              }`}
            />
            {isSocketConnected ? "Live connected" : "Connecting..."}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
        {visibleNavItems.map((item) => {
          const isActive = pathname.startsWith(item.matchPrefix);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-text-secondary hover:bg-primary-light hover:text-primary"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  isActive
                    ? "text-primary-foreground"
                    : "text-text-secondary group-hover:text-primary"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-secondary/50 p-2.5">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarFallback className="bg-primary-light text-primary text-xs font-semibold">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground leading-tight">
              {user.name}
            </p>
            <p className="truncate text-[11px] capitalize text-muted-foreground">
              {user.role}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Log out"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <SocketProvider>
      <div className="flex h-screen w-full overflow-hidden bg-background">
        {/* Desktop Main Navigation Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-border bg-card">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-64 max-w-[82vw] flex-col bg-card shadow-xl">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-2 top-3 z-20"
              >
                <X className="h-4 w-4" />
              </Button>
              {renderSidebarContent(() => setMobileMenuOpen(false))}
            </aside>
          </div>
        )}

        {/* Right Workspace with Unified Beautiful Top Navbar */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 sm:px-6 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden h-9 w-9 shrink-0"
              >
                <Menu className="h-5 w-5" />
              </Button>

              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-foreground leading-tight">
                  {navbarMeta.title}
                </h1>
                <p className="hidden sm:block truncate text-xs text-muted-foreground">
                  {navbarMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {navbarMeta.section === "chat" && isAdmin && (
                <CreateRoomDialog triggerLabel="New Room" />
              )}

              {navbarMeta.section === "rooms" && isAdmin && (
                <CreateRoomDialog triggerLabel="Create Room" />
              )}

              {navbarMeta.section === "dashboard" && isAdmin && (
                <>
                  <Link href="/admin/users" className="hidden sm:inline-flex">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 rounded-[9px] bg-card"
                    >
                      <Users className="mr-1.5 h-4 w-4" />
                      Manage Users
                    </Button>
                  </Link>
                  <Link href="/chat/general">
                    <Button
                      size="sm"
                      className="h-9 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover"
                    >
                      <span className="hidden sm:inline">Open Chat</span>
                      <MessageSquare className="h-4 w-4 sm:hidden" />
                      <ArrowRight className="ml-1.5 hidden sm:inline h-4 w-4" />
                    </Button>
                  </Link>
                </>
              )}

              {navbarMeta.section === "users" && isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setCreateUserOpen(true)}
                  className="h-9 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover font-medium"
                >
                  <UserPlus className="mr-1.5 h-4 w-4" />
                  <span className="hidden sm:inline">Create Member</span>
                  <span className="sm:hidden">Add</span>
                </Button>
              )}

              <div className="hidden sm:flex h-6 w-px bg-border mx-1" />
              <ThemeToggle />
              <Link
                href="/profile"
                className="hidden sm:flex items-center gap-2 rounded-full border border-border bg-surface-secondary/60 pl-1 pr-3 py-1 transition-colors hover:border-primary/30 hover:bg-primary-light/60"
              >
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary text-primary-foreground text-[11px] font-semibold">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-28 truncate text-xs font-medium text-foreground">
                  {user.name}
                </span>
              </Link>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-auto">{children}</main>
        </div>
      </div>

      <CreateUserDialog
        open={createUserOpen}
        onOpenChange={setCreateUserOpen}
      />
    </SocketProvider>
  );
}
