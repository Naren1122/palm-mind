"use client";

import { MessageSquare, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { AdminAccessDenied } from "@/components/layout/AdminAccessDenied";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/features/auth/auth_store";
import { useChatStore } from "@/features/chat/chat_store";
import { useRooms } from "@/features/rooms/use_rooms";
import { getInitials } from "@/lib/format_utils";
import { LiveStatsCards } from "./LiveStatsCards";

export function AdminDashboardView() {
  const user = useAuthStore((state) => state.user);
  const onlineUsers = useChatStore((state) => state.onlineUsers);
  const { data: rooms = [] } = useRooms();
  const groupRooms = rooms.filter((room) => room.roomType !== "direct");

  if (user && user.role !== "admin") {
    return (
      <AdminAccessDenied message="You do not have permission to view the admin dashboard." />
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* KPI Cards (Real backend stats only) */}
      <LiveStatsCards />

      {/* Two-Column Overview */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Rooms Summary */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[17px] font-semibold text-foreground">
                Active Rooms
              </h2>
              <p className="text-xs text-muted-foreground">
                Message totals aggregated directly from MongoDB
              </p>
            </div>
            <Link
              href="/rooms"
              className="text-xs font-semibold text-primary hover:underline underline-offset-4"
            >
              View all
            </Link>
          </div>

          <div className="divide-y divide-border">
            {groupRooms.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No rooms available yet.
              </p>
            ) : (
              groupRooms.map((room) => (
                <Link
                  key={room.id}
                  href={`/chat/${room.slug}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-surface-secondary/60 px-2 rounded-lg"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <MessagesSquare className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {room.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {room.isDefault ? "Open channel" : "Team channel"}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-surface-secondary text-text-secondary tabular-nums"
                  >
                    <MessageSquare className="mr-1 h-3 w-3" />
                    {room.messageCount}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Live Online Users */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[17px] font-semibold text-foreground">
                Online Team Members
              </h2>
              <p className="text-xs text-muted-foreground">
                Live Socket.IO connected users right now
              </p>
            </div>
            <Badge className="rounded-full bg-success/12 text-success hover:bg-success/12 tabular-nums">
              {onlineUsers.length} active
            </Badge>
          </div>

          <div className="divide-y divide-border">
            {onlineUsers.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No active socket sessions reported yet.
              </p>
            ) : (
              onlineUsers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 py-3 px-2"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-primary-light text-primary text-xs font-semibold">
                          {getInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-success" />
                    </div>
                    <p className="truncate text-sm font-medium text-foreground">
                      {member.name}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={`rounded-full capitalize text-xs ${member.role === "admin"
                      ? "bg-primary-light text-primary"
                      : "bg-surface-secondary text-text-secondary"
                      }`}
                  >
                    {member.role}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
