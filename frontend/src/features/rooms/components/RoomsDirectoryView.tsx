"use client";

import {
  ArrowRight,
  Clock,
  Loader2,
  Lock,
  MessageSquare,
  MessagesSquare,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/auth/auth_store";
import type { RoomDTO } from "../room_types";
import { useRoomMutations, useRooms } from "../use_rooms";
import { RoomMembersDialog } from "./RoomMembersDialog";

export function RoomsDirectoryView() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === "admin";
  const { data: rooms = [], isLoading, isError, refetch } = useRooms();
  const {
    deleteRoomMutation,
    requestJoinMutation,
    leaveRoomMutation,
  } = useRoomMutations();
  const [roomToDelete, setRoomToDelete] = useState<RoomDTO | null>(null);

  const groupRooms = useMemo(
    () => rooms.filter((room) => room.roomType !== "direct"),
    [rooms]
  );

  const handleConfirmDelete = async () => {
    if (!roomToDelete) return;
    try {
      await deleteRoomMutation.mutateAsync(roomToDelete.slug);
      setRoomToDelete(null);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-card p-8 text-center space-y-3">
          <p className="text-sm text-destructive">Failed to load rooms.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="rounded-[9px]"
          >
            Retry
          </Button>
        </div>
      ) : groupRooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">No rooms yet</p>
          <p className="text-xs text-muted-foreground">
            {isAdmin
              ? "Create your first room to get conversations started."
              : "Ask an administrator to create a room."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groupRooms.map((room) => {
            const isJoined =
              room.isDefault || isAdmin || room.membershipStatus === "joined";
            const isPending = !isJoined && room.membershipStatus === "pending";

            return (
              <article
                key={room.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors hover:border-primary/30"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                      {isPending ? (
                        <Clock className="h-5 w-5 text-warning" />
                      ) : !isJoined ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <MessagesSquare className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {room.isDefault ? (
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-primary-light text-primary text-[11px]"
                        >
                          Open
                        </Badge>
                      ) : isPending ? (
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-warning/15 text-warning text-[11px]"
                        >
                          Pending
                        </Badge>
                      ) : isJoined ? (
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-success/12 text-success text-[11px]"
                        >
                          Joined
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-surface-secondary text-text-secondary text-[11px]"
                        >
                          Approval Needed
                        </Badge>
                      )}
                      <Badge
                        variant="secondary"
                        className="rounded-full bg-surface-secondary text-text-secondary text-[11px] tabular-nums"
                      >
                        <MessageSquare className="mr-1 h-3 w-3" />
                        {room.messageCount}
                      </Badge>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      {room.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-text-secondary line-clamp-2">
                      {room.description || "Workspace discussion channel."}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                  {isJoined ? (
                    <Link href={`/chat/${room.slug}`} className="flex-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full h-9 rounded-[9px] bg-card hover:bg-primary-light hover:text-primary hover:border-primary/30"
                      >
                        Open
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  ) : isPending ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled
                      className="flex-1 h-9 rounded-[9px]"
                    >
                      <Clock className="mr-1.5 h-3.5 w-3.5 text-warning" />
                      Pending Approval
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      disabled={requestJoinMutation.isPending}
                      onClick={() => requestJoinMutation.mutate(room.slug)}
                      className="flex-1 h-9 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover"
                    >
                      Request to Join
                    </Button>
                  )}

                  {isAdmin && !room.isDefault && (
                    <>
                      <RoomMembersDialog
                        slug={room.slug}
                        roomName={room.name}
                        pendingCount={room.pendingCount}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete #${room.slug}`}
                        onClick={() => setRoomToDelete(room)}
                        className="h-9 w-9 shrink-0 rounded-[9px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}

                  {!isAdmin && !room.isDefault && isJoined && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={leaveRoomMutation.isPending}
                      onClick={() => leaveRoomMutation.mutate(room.slug)}
                      className="h-9 rounded-[9px] text-xs text-muted-foreground hover:text-destructive"
                    >
                      Leave
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={Boolean(roomToDelete)}
        onOpenChange={(open) => {
          if (!open) setRoomToDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete #{roomToDelete?.slug}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-semibold text-foreground">
                {roomToDelete?.name}
              </span>{" "}
              and all messages inside it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-[9px]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteRoomMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmDelete();
              }}
              className="rounded-[9px] bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteRoomMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete Room
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
