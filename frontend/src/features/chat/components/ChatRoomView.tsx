"use client";

import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronUp,
  Clock,
  Info,
  Loader2,
  Lock,
  MessageSquare,
  MessagesSquare,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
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
import { useAuthStore } from "@/features/auth/auth_store";
import { RoomMembersDialog } from "@/features/rooms/components/RoomMembersDialog";
import { useRoomMutations, useRooms } from "@/features/rooms/use_rooms";
import { getInitials } from "@/lib/format_utils";
import { getSocketClient } from "@/lib/socket_client";
import { chatApi } from "../chat_api";
import { useChatStore } from "../chat_store";
import type { MessageDTO, MessagesPage } from "../chat_types";
import {
  appendMessageToCache,
  removeMessageFromCache,
  roomMessagesQueryKey,
  useDeleteMessageMutation,
  useRoomMessages,
} from "../use_room_messages";
import { MessageInput } from "./MessageInput";
import { MessageItem } from "./MessageItem";
import { RoomConversationSidebar } from "./RoomConversationSidebar";
import { TypingIndicator } from "./TypingIndicator";

interface ChatRoomViewProps {
  slug: string;
}

const EMPTY_TYPING_USERS: Array<{ id: string; name: string }> = [];

export function ChatRoomView({ slug }: ChatRoomViewProps) {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const onlineCount = useChatStore((state) => state.onlineCount);
  const isSocketConnected = useChatStore((state) => state.isSocketConnected);
  const typingUsers = useChatStore(
    (state) => state.typingByRoom[slug] ?? EMPTY_TYPING_USERS
  );
  const { data: rooms = [], isLoading: isRoomsLoading } = useRooms();
  const { requestJoinMutation, leaveRoomMutation } = useRoomMutations();
  const deleteMessageMutation = useDeleteMessageMutation();
  const [showMobileList, setShowMobileList] = useState(false);

  const activeRoom = useMemo(
    () => rooms.find((room) => room.slug === slug),
    [rooms, slug]
  );

  const isDirectRoom = activeRoom?.roomType === "direct";
  const isAdmin = user?.role === "admin";
  const isRoomLocked = Boolean(
    activeRoom &&
      activeRoom.roomType !== "direct" &&
      !activeRoom.isDefault &&
      !isAdmin &&
      activeRoom.membershipStatus !== "joined"
  );

  const canFetchMessages = Boolean(slug) && !isRoomsLoading && !isRoomLocked;

  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useRoomMessages(canFetchMessages ? slug : "");

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);

  const messages = useMemo<MessageDTO[]>(() => {
    if (!data) return [];
    const reversedPages = [...data.pages].reverse();
    return reversedPages.flatMap((page) => page.messages);
  }, [data]);

  const otherTypingUsers = useMemo(
    () => typingUsers.filter((typingUser) => typingUser.id !== user?.id),
    [typingUsers, user?.id]
  );

  // Join / leave room over Socket.IO only when user has approved access
  useEffect(() => {
    if (!user || !slug || isRoomLocked || isRoomsLoading) return;
    const socket = getSocketClient();

    const joinRoom = () => {
      socket.emit("room:join", { slug });
    };

    if (socket.connected) {
      joinRoom();
    } else {
      socket.once("connect", joinRoom);
    }

    return () => {
      socket.off("connect", joinRoom);
      if (socket.connected) {
        socket.emit("room:leave", { slug });
      }
    };
  }, [isRoomLocked, isRoomsLoading, slug, user]);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  const handleTypingStart = useCallback(() => {
    const socket = getSocketClient();
    if (socket.connected && !isRoomLocked) {
      socket.emit("typing:start", { slug });
    }
  }, [isRoomLocked, slug]);

  const handleTypingStop = useCallback(() => {
    const socket = getSocketClient();
    if (socket.connected) {
      socket.emit("typing:stop", { slug });
    }
  }, [slug]);

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      deleteMessageMutation.mutate(messageId);
    },
    [deleteMessageMutation]
  );

  const handleSendMessage = useCallback(
    async (content: string) => {
      if (!user || isRoomLocked) return;

      const clientTempId = crypto.randomUUID();
      const nowIso = new Date().toISOString();

      const optimisticMessage: MessageDTO = {
        id: clientTempId,
        roomId: activeRoom?.id ?? slug,
        roomSlug: slug,
        senderId: user.id,
        senderName: user.name,
        content,
        type: "text",
        clientTempId,
        createdAt: nowIso,
        updatedAt: nowIso,
        isOptimistic: true,
      };

      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        roomMessagesQueryKey(slug),
        (oldData) => appendMessageToCache(oldData, optimisticMessage)
      );

      const socket = getSocketClient();

      if (socket.connected) {
        socket.emit("message:send", { slug, content, clientTempId });
        return;
      }

      try {
        const persisted = await chatApi.sendMessageRest(
          slug,
          content,
          clientTempId
        );
        queryClient.setQueryData<InfiniteData<MessagesPage>>(
          roomMessagesQueryKey(slug),
          (oldData) => appendMessageToCache(oldData, persisted)
        );
      } catch {
        queryClient.setQueryData<InfiniteData<MessagesPage>>(
          roomMessagesQueryKey(slug),
          (oldData) => removeMessageFromCache(oldData, clientTempId)
        );
        toast.error("Message failed to send. Please try again.");
      }
    },
    [activeRoom?.id, isRoomLocked, queryClient, slug, user]
  );

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Middle Conversation Sidebar */}
      <div
        className={`${
          showMobileList ? "flex w-full" : "hidden"
        } md:flex md:w-72 xl:w-80 shrink-0 flex-col`}
      >
        <RoomConversationSidebar
          activeSlug={slug}
          onSelectRoom={() => setShowMobileList(false)}
        />
      </div>

      {/* Main Chat Panel */}
      <section
        className={`${
          showMobileList ? "hidden" : "flex"
        } md:flex min-w-0 flex-1 flex-col bg-background`}
      >
        {/* Chat Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Back to conversations"
              onClick={() => setShowMobileList(true)}
              className="md:hidden h-8 w-8 shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            {isDirectRoom ? (
              <Avatar className="h-10 w-10 shrink-0">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                  {getInitials(activeRoom?.name ?? slug)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                {isRoomLocked ? (
                  <Lock className="h-5 w-5" />
                ) : (
                  <MessagesSquare className="h-5 w-5" />
                )}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[17px] font-semibold text-foreground">
                  {activeRoom?.name ?? slug}
                </h1>
                <Badge
                  variant="secondary"
                  className="hidden sm:inline-flex rounded-full bg-primary-light text-primary text-[11px] font-medium"
                >
                  {isDirectRoom
                    ? "Private Chat"
                    : activeRoom?.isDefault
                      ? "Open Channel"
                      : "Team Channel"}
                </Badge>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {isDirectRoom
                  ? activeRoom?.peerUser?.email || "Private 1-to-1 conversation"
                  : activeRoom?.description || "Real-time team conversation channel"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {user?.role === "admin" && activeRoom && !isDirectRoom && !activeRoom.isDefault && (
              <RoomMembersDialog
                slug={activeRoom.slug}
                roomName={activeRoom.name}
                pendingCount={activeRoom.pendingCount}
              />
            )}

            {user?.role !== "admin" &&
              activeRoom &&
              !isDirectRoom &&
              !activeRoom.isDefault &&
              activeRoom.membershipStatus === "joined" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={leaveRoomMutation.isPending}
                  onClick={() => leaveRoomMutation.mutate(activeRoom.slug)}
                  className="hidden sm:inline-flex h-9 rounded-[9px] text-xs"
                >
                  Leave Room
                </Button>
              )}

            <Dialog>
              <DialogTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Conversation information"
                    className="h-9 w-9 rounded-[9px]"
                  />
                }
              >
                <Info className="h-4 w-4" />
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-2xl">
                <DialogHeader>
                  <DialogTitle>{activeRoom?.name ?? slug}</DialogTitle>
                  <DialogDescription>
                    {isDirectRoom
                      ? "Private 1-to-1 conversation between two team members."
                      : activeRoom?.description ||
                        "Real-time workspace channel powered by Socket.IO & MongoDB."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl bg-surface-secondary px-4 py-3">
                    <span className="text-text-secondary">Channel type</span>
                    <span className="font-medium text-foreground">
                      {isDirectRoom
                        ? "1-to-1 Direct"
                        : activeRoom?.isDefault
                          ? "Open Workspace"
                          : "Admin-Approved Group"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-surface-secondary px-4 py-3">
                    <span className="text-text-secondary flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4" />
                      Saved messages
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {activeRoom?.messageCount ?? messages.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-surface-secondary px-4 py-3">
                    <span className="text-text-secondary flex items-center gap-1.5">
                      <Users className="h-4 w-4" />
                      Online now
                    </span>
                    <span className="font-semibold tabular-nums text-success">
                      {onlineCount}
                    </span>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        {/* Locked Room Gate (Non-General rooms require Admin approval!) */}
        {isRoomLocked && activeRoom ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-[0_2px_12px_rgba(15,23,42,0.04)] space-y-4">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                  activeRoom.membershipStatus === "pending"
                    ? "bg-warning/15 text-warning"
                    : "bg-primary-light text-primary"
                }`}
              >
                {activeRoom.membershipStatus === "pending" ? (
                  <Clock className="h-7 w-7" />
                ) : (
                  <Lock className="h-7 w-7" />
                )}
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-foreground">
                  {activeRoom.membershipStatus === "pending"
                    ? "Waiting for admin approval"
                    : `Join ${activeRoom.name} to chat`}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {activeRoom.membershipStatus === "pending"
                    ? "Your join request has been submitted. Once an admin approves it, this room will unlock automatically."
                    : "Only General is open to everyone. Request access below and an administrator will review your request."}
                </p>
              </div>

              {activeRoom.membershipStatus === "pending" ? (
                <Badge className="rounded-full bg-warning/15 text-warning px-3 py-1 text-xs">
                  Pending Approval
                </Badge>
              ) : (
                <Button
                  type="button"
                  disabled={requestJoinMutation.isPending}
                  onClick={() => requestJoinMutation.mutate(activeRoom.slug)}
                  className="h-10 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover px-6"
                >
                  {requestJoinMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Request to Join
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Scrollable Message History */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              <div className="mx-auto flex max-w-4xl flex-col gap-4">
                {hasNextPage && (
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isFetchingNextPage}
                      onClick={() => void fetchNextPage()}
                      className="rounded-full bg-card text-xs"
                    >
                      {isFetchingNextPage ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ChevronUp className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Load older messages
                    </Button>
                  </div>
                )}

                {isLoading || isRoomsLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`flex items-end gap-2.5 ${
                          idx % 2 === 1 ? "justify-end" : "justify-start"
                        }`}
                      >
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton
                          className={`h-14 rounded-2xl ${
                            idx % 2 === 1 ? "w-56" : "w-72"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                ) : isError ? (
                  <div className="mx-auto max-w-sm rounded-2xl border border-destructive/30 bg-card p-6 text-center space-y-3">
                    <p className="text-sm font-medium text-destructive">
                      Failed to load messages for #{slug}.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void refetch()}
                      className="rounded-[9px]"
                    >
                      Try again
                    </Button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="mx-auto my-12 max-w-sm rounded-2xl border border-dashed border-border bg-card p-8 text-center space-y-2">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light text-primary">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      No messages yet
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Start the conversation by sending the first message below.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isOwn = Boolean(user && message.senderId === user.id);
                    const canDelete = Boolean(
                      user &&
                        (user.role === "admin" || message.senderId === user.id)
                    );

                    return (
                      <MessageItem
                        key={message.id}
                        message={message}
                        isOwnMessage={isOwn}
                        canDelete={canDelete}
                        onDelete={handleDeleteMessage}
                      />
                    );
                  })
                )}

                <div ref={bottomRef} />
              </div>
            </div>

            {/* Typing Indicator + Composer */}
            <div className="shrink-0 border-t border-border bg-background/95 px-4 pt-2 pb-4 sm:px-6">
              <div className="mx-auto max-w-4xl space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <TypingIndicator users={otherTypingUsers} />
                  {!isSocketConnected && (
                    <span className="text-[11px] font-medium text-warning">
                      Reconnecting live socket...
                    </span>
                  )}
                </div>
                <MessageInput
                  roomName={activeRoom?.name ?? slug}
                  onSendMessage={handleSendMessage}
                  onTypingStart={handleTypingStart}
                  onTypingStop={handleTypingStop}
                />
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
