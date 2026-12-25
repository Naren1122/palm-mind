"use client";

import { Hash, MessageSquare, Radio, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatStore } from "@/features/chat/chat_store";
import { useOverviewStats } from "../use_overview_stats";

interface LiveStatsCardsProps {
  compact?: boolean;
}

export function LiveStatsCards({ compact = false }: LiveStatsCardsProps) {
  const { data: stats, isLoading, isError } = useOverviewStats();
  const liveOnlineCount = useChatStore((state) => state.onlineCount);

  if (isLoading) {
    return (
      <div
        className={
          compact
            ? "grid grid-cols-2 gap-3"
            : "flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-2 xl:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pb-0"
        }
      >
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className={`rounded-2xl border border-border bg-card p-5 space-y-3 ${
              compact ? "" : "min-w-[168px] shrink-0 snap-start sm:min-w-0"
            }`}
          >
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        Unable to load workspace statistics right now.
      </div>
    );
  }

  const cards = [
    {
      label: "Total Users",
      description: "Registered team members",
      value: stats.totalUsers,
      icon: Users,
      iconClass: "bg-primary-light text-primary",
    },
    {
      label: "Total Messages",
      description: "Saved in MongoDB history",
      value: stats.totalMessages,
      icon: MessageSquare,
      iconClass: "bg-info/12 text-info",
    },
    {
      label: "Total Rooms",
      description: "Active workspace channels",
      value: stats.totalRooms,
      icon: Hash,
      iconClass: "bg-warning/12 text-warning",
    },
    {
      label: "Online Now",
      description: "Live Socket.IO sessions",
      value: Math.max(liveOnlineCount, stats.onlineUsers),
      icon: Radio,
      iconClass: "bg-success/12 text-success",
    },
  ];

  return (
    <div
      className={
        compact
          ? "grid grid-cols-2 gap-3"
          : "flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-2 xl:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pb-0"
      }
    >
      {cards.map(({ label, description, value, icon: Icon, iconClass }) => (
        <div
          key={label}
          className={`rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors hover:border-primary/30 ${
            compact ? "" : "min-w-[168px] shrink-0 snap-start sm:min-w-0"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${iconClass}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {value.toLocaleString()}
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">{label}</p>
          {!compact && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      ))}
    </div>
  );
}
