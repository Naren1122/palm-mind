"use client";

import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/auth_store";
import { useChatStore } from "@/features/chat/chat_store";
import type {
  MessageDTO,
  MessagesPage,
  OnlineUser,
  TypingUser,
  UserRoomEventPayload,
} from "@/features/chat/chat_types";
import {
  appendMessageToCache,
  removeMessageFromCache,
  roomMessagesQueryKey,
} from "@/features/chat/use_room_messages";
import {
  ROOMS_QUERY_KEY,
  roomMembersQueryKey,
} from "@/features/rooms/use_rooms";
import type { OverviewStats } from "@/features/stats/stats_types";
import { STATS_QUERY_KEY } from "@/features/stats/use_overview_stats";
import { disconnectSocketClient, getSocketClient } from "@/lib/socket_client";

interface SocketProviderProps {
  children: ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const setPresence = useChatStore((state) => state.setPresence);
  const setTypingForRoom = useChatStore((state) => state.setTypingForRoom);
  const setSocketConnected = useChatStore((state) => state.setSocketConnected);
  const resetChatState = useChatStore((state) => state.resetChatState);

  useEffect(() => {
    if (!user) {
      disconnectSocketClient();
      resetChatState();
      return;
    }

    const socket = getSocketClient();

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handlePresenceUpdate = (payload: {
      onlineCount: number;
      users: OnlineUser[];
    }) => {
      setPresence(payload.onlineCount, payload.users);
    };

    const handleStatsUpdated = (stats: OverviewStats) => {
      queryClient.setQueryData<OverviewStats>(STATS_QUERY_KEY, stats);
    };

    const handleMessageNew = (message: MessageDTO) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        roomMessagesQueryKey(message.roomSlug),
        (oldData) => appendMessageToCache(oldData, message)
      );
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
    };

    const handleMessageDeleted = (payload: {
      messageId: string;
      slug: string;
    }) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        roomMessagesQueryKey(payload.slug),
        (oldData) => removeMessageFromCache(oldData, payload.messageId)
      );
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
    };

    const handleTypingUpdate = (payload: {
      slug: string;
      users: TypingUser[];
    }) => {
      setTypingForRoom(payload.slug, payload.users);
    };

    const handleUserJoined = (payload: UserRoomEventPayload) => {
      if (payload.user.id === user.id) return;

      toast.info(`${payload.user.name} joined #${payload.slug}`);

      const systemMessage: MessageDTO = {
        id: `sys-join-${payload.user.id}-${payload.timestamp}`,
        roomId: payload.slug,
        roomSlug: payload.slug,
        senderId: null,
        senderName: "System",
        content: `${payload.user.name} joined the room`,
        type: "system",
        createdAt: payload.timestamp,
        updatedAt: payload.timestamp,
      };

      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        roomMessagesQueryKey(payload.slug),
        (oldData) => appendMessageToCache(oldData, systemMessage)
      );
    };

    const handleUserLeft = (payload: UserRoomEventPayload) => {
      if (payload.user.id === user.id) return;

      const systemMessage: MessageDTO = {
        id: `sys-leave-${payload.user.id}-${payload.timestamp}`,
        roomId: payload.slug,
        roomSlug: payload.slug,
        senderId: null,
        senderName: "System",
        content: `${payload.user.name} left the room`,
        type: "system",
        createdAt: payload.timestamp,
        updatedAt: payload.timestamp,
      };

      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        roomMessagesQueryKey(payload.slug),
        (oldData) => appendMessageToCache(oldData, systemMessage)
      );
    };

    const handleRoomMembershipUpdated = (payload: { slug: string }) => {
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      if (payload?.slug) {
        void queryClient.invalidateQueries({
          queryKey: roomMembersQueryKey(payload.slug),
        });
      }
    };

    const handleErrorEvent = (payload: { message?: string }) => {
      if (payload?.message) {
        toast.error(payload.message);
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("presence:update", handlePresenceUpdate);
    socket.on("stats:updated", handleStatsUpdated);
    socket.on("message:new", handleMessageNew);
    socket.on("message:deleted", handleMessageDeleted);
    socket.on("typing:update", handleTypingUpdate);
    socket.on("user:joined", handleUserJoined);
    socket.on("user:left", handleUserLeft);
    socket.on("room:membership-updated", handleRoomMembershipUpdated);
    socket.on("error:event", handleErrorEvent);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("presence:update", handlePresenceUpdate);
      socket.off("stats:updated", handleStatsUpdated);
      socket.off("message:new", handleMessageNew);
      socket.off("message:deleted", handleMessageDeleted);
      socket.off("typing:update", handleTypingUpdate);
      socket.off("user:joined", handleUserJoined);
      socket.off("user:left", handleUserLeft);
      socket.off("room:membership-updated", handleRoomMembershipUpdated);
      socket.off("error:event", handleErrorEvent);
    };
  }, [
    queryClient,
    resetChatState,
    setPresence,
    setSocketConnected,
    setTypingForRoom,
    user,
  ]);

  return <>{children}</>;
}
