"use client";

import { Check, Loader2, UserMinus, Users, X } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getInitials } from "@/lib/format_utils";
import { useRoomMembers, useRoomMutations } from "../use_rooms";

interface RoomMembersDialogProps {
  slug: string;
  roomName: string;
  pendingCount?: number;
}

export function RoomMembersDialog({
  slug,
  roomName,
  pendingCount = 0,
}: RoomMembersDialogProps) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useRoomMembers(slug, open);
  const {
    approveRequestMutation,
    rejectRequestMutation,
    removeMemberMutation,
  } = useRoomMutations();

  const members = data?.members ?? [];
  const pendingRequests = data?.pendingRequests ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-[9px] bg-card gap-1.5"
          />
        }
      >
        <Users className="h-4 w-4" />
        <span>Members</span>
        {pendingCount > 0 && (
          <Badge className="ml-0.5 h-5 min-w-5 rounded-full bg-warning px-1.5 text-[11px] font-semibold text-white">
            {pendingCount}
          </Badge>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Members & Join Requests — #{slug}</DialogTitle>
          <DialogDescription>
            Approve or reject pending join requests and manage approved members
            in {roomName}.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : isError ? (
          <p className="py-6 text-center text-sm text-destructive">
            Failed to load room members.
          </p>
        ) : (
          <div className="max-h-[60vh] space-y-5 overflow-y-auto pr-1">
            {/* Pending Requests */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Pending Approval ({pendingRequests.length})
                </h3>
              </div>

              {pendingRequests.length === 0 ? (
                <p className="rounded-xl bg-surface-secondary px-3 py-3 text-xs text-muted-foreground">
                  No pending join requests right now.
                </p>
              ) : (
                <ul className="space-y-2">
                  {pendingRequests.map((reqUser) => (
                    <li
                      key={reqUser.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/5 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-warning/20 text-warning text-xs font-semibold">
                            {getInitials(reqUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {reqUser.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {reqUser.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          disabled={approveRequestMutation.isPending}
                          onClick={() =>
                            approveRequestMutation.mutate({
                              slug,
                              userId: reqUser.id,
                            })
                          }
                          className="h-8 rounded-lg bg-success text-white hover:bg-success/90"
                        >
                          {approveRequestMutation.isPending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="mr-1 h-3.5 w-3.5" />
                          )}
                          Approve
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`Reject ${reqUser.name}`}
                          disabled={rejectRequestMutation.isPending}
                          onClick={() =>
                            rejectRequestMutation.mutate({
                              slug,
                              userId: reqUser.id,
                            })
                          }
                          className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Approved Members */}
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Approved Members ({members.length})
              </h3>

              {members.length === 0 ? (
                <p className="rounded-xl bg-surface-secondary px-3 py-3 text-xs text-muted-foreground">
                  No explicitly added members yet. Admins and #general have
                  access automatically.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary-light text-primary text-xs font-semibold">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {member.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {member.email}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${member.name}`}
                        disabled={removeMemberMutation.isPending}
                        onClick={() =>
                          removeMemberMutation.mutate({
                            slug,
                            userId: member.id,
                          })
                        }
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <UserMinus className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
