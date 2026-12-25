"use client";

import {
  Clock,
  Loader2,
  Lock,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/auth/auth_store";
import { useRoomMutations, useRooms } from "@/features/rooms/use_rooms";
import { useOverviewStats } from "@/features/stats/use_overview_stats";
import { useDirectoryUsers } from "@/features/users/use_users";
import { getInitials } from "@/lib/format_utils";
import { useChatStore } from "../chat_store";

interface RoomConversationSidebarProps {
  activeSlug: string;
  onSelectRoom?: () => void;
}

export function RoomConversationSidebar({
  activeSlug,
  onSelectRoom,
}: RoomConversationSidebarProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [openingUserId, setOpeningUserId] = useState<string | null>(null);
  const user = useAuthStore((state) => state.user);
  const onlineUsers = useChatStore((state) => state.onlineUsers);
  const onlineCount = useChatStore((state) => state.onlineCount);

  const onlineIds = useMemo(
    () => new Set(onlineUsers.map((u) => u.id)),
    [onlineUsers]
  );

  const { data: rooms = [], isLoading, isError, refetch } = useRooms();
  const { data: directoryUsers = [], isLoading: isDirectoryLoading } =
    useDirectoryUsers("");
  const { createDirectRoomMutation } = useRoomMutations();
  const { data: stats } = useOverviewStats();

  const groupRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter(
      (room) =>
        room.roomType !== "direct" &&
        (!q ||
          room.name.toLowerCase().includes(q) ||
          room.slug.toLowerCase().includes(q))
    );
  }, [rooms, search]);

  // Sort online teammates first, then offline teammates alphabetically
  const teamMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return directoryUsers
      .filter(
        (member) =>
          !q ||
          member.name.toLowerCase().includes(q) ||
          member.email.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aOnline = onlineIds.has(a.id) ? 0 : 1;
        const bOnline = onlineIds.has(b.id) ? 0 : 1;
        if (aOnline !== bOnline) return aOnline - bOnline;
        return a.name.localeCompare(b.name);
      });
  }, [directoryUsers, onlineIds, search]);

  const handleOpenDirectChat = async (targetUserId: string) => {
    if (!user || targetUserId === user.id || openingUserId) return;
    setOpeningUserId(targetUserId);
    try {
      const dmRoom = await createDirectRoomMutation.mutateAsync(targetUserId);
      onSelectRoom?.();
      router.push(`/chat/${dmRoom.slug}`);
    } finally {
      setOpeningUserId(null);
    }
  };

  return (
    <div className="flex h-full flex-col border-r border-border bg-card">
      {/* Search + KPI Strip (Title & New Room moved to unified top Navbar) */}
      <div className="space-y-3 border-b border-border p-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search channels or people..."
            aria-label="Search channels or people"
            className="h-9 rounded-[9px] bg-surface-secondary pl-9 border-border"
          />
        </div>

        {/* Live KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-[9px] bg-primary-light px-2.5 py-2 text-center">
            <p className="text-sm font-bold text-primary tabular-nums">
              {stats?.totalUsers ?? "—"}
            </p>
            <p className="text-[10px] font-medium text-text-secondary">Users</p>
          </div>
          <div className="rounded-[9px] bg-surface-secondary px-2.5 py-2 text-center">
            <p className="text-sm font-bold text-foreground tabular-nums">
              {stats?.totalMessages ?? "—"}
            </p>
            <p className="text-[10px] font-medium text-text-secondary">Chats</p>
          </div>
          <div className="rounded-[9px] bg-success/10 px-2.5 py-2 text-center">
            <p className="text-sm font-bold text-success tabular-nums">
              {onlineCount}
            </p>
            <p className="text-[10px] font-medium text-text-secondary">Online</p>
          </div>
        </div>
      </div>

      {/* Channels & Team Members (Online + Offline) */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-5">
        <div className="space-y-1">
          <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Channels
          </p>

          {isLoading ? (
            <div className="space-y-2 px-1">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-11 w-full rounded-[10px]" />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-[9px] border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive space-y-2">
              <p>Could not load rooms.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          ) : groupRooms.length === 0 ? (
            <p className="px-2 py-2 text-xs text-muted-foreground">
              No channels found.
            </p>
          ) : (
            groupRooms.map((room) => {
              const isActive = room.slug === activeSlug;
              const isJoined =
                room.isDefault ||
                user?.role === "admin" ||
                room.membershipStatus === "joined";
              const isLocked = !isJoined;

              return (
                <Link
                  key={room.id}
                  href={`/chat/${room.slug}`}
                  onClick={onSelectRoom}
                  className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 transition-colors ${
                    isActive
                      ? "bg-primary-light text-primary"
                      : "text-foreground hover:bg-surface-secondary"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-surface-secondary text-text-secondary"
                    }`}
                  >
                    {room.membershipStatus === "pending" && !isJoined ? (
                      <Clock className="h-4 w-4 text-warning" />
                    ) : isLocked ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <MessagesSquare className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-tight">
                      {room.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {room.membershipStatus === "pending" && !isJoined
                        ? "Pending approval"
                        : isLocked
                          ? "Approval required"
                          : room.isDefault
                            ? "Open channel"
                            : "Team channel"}
                    </p>
                  </div>
                  {user?.role === "admin" && room.pendingCount > 0 ? (
                    <Badge className="h-5 min-w-5 rounded-full bg-warning px-1.5 text-[10px] font-semibold text-white">
                      {room.pendingCount}
                    </Badge>
                  ) : (
                    <span
                      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                        isActive
                          ? "bg-primary-soft text-primary"
                          : "bg-surface-secondary text-text-secondary"
                      }`}
                    >
                      <MessageSquare className="h-3 w-3" />
                      {room.messageCount}
                    </span>
                  )}
                </Link>
              );
            })
          )}
        </div>

        {/* Team Members — Online first, Offline below (click anyone to 1-to-1 chat!) */}
        <div className="space-y-1.5">
          <p className="flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              Team Members
            </span>
            <span className="tabular-nums text-success">
              {onlineCount} online
            </span>
          </p>

          {isDirectoryLoading ? (
            <div className="space-y-2 px-1">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-10 w-full rounded-[10px]" />
              ))}
            </div>
          ) : teamMembers.length === 0 ? (
            <p className="px-2 py-2 text-xs text-muted-foreground">
              No teammates found.
            </p>
          ) : (
            <ul className="space-y-1">
              {teamMembers.map((member) => {
                const isOnline = onlineIds.has(member.id);
                const isOpening = openingUserId === member.id;

                return (
                  <li key={member.id}>
                    <button
                      type="button"
                      disabled={Boolean(openingUserId)}
                      onClick={() => void handleOpenDirectChat(member.id)}
                      className="group flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-primary-light"
                    >
                      <div className="relative">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary-light text-primary text-[11px] font-semibold">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span
                          aria-label={isOnline ? "Online" : "Offline"}
                          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${
                            isOnline ? "bg-success" : "bg-text-muted/60"
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-foreground group-hover:text-primary">
                          {member.name}
                        </p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          <span
                            className={isOnline ? "text-success font-medium" : ""}
                          >
                            {isOnline ? "Online" : "Offline"}
                          </span>{" "}
                          &middot; Click to message
                        </p>
                      </div>
                      {isOpening ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                      ) : (
                        <MessageCircle className="h-4 w-4 shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
