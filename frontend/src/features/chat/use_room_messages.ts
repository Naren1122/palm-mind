"use client";

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api_client";
import { chatApi } from "./chat_api";
import type { MessageDTO, MessagesPage } from "./chat_types";

export function roomMessagesQueryKey(slug: string) {
  return ["messages", slug] as const;
}

export function useRoomMessages(slug: string) {
  return useInfiniteQuery<
    MessagesPage,
    Error,
    InfiniteData<MessagesPage>,
    ReturnType<typeof roomMessagesQueryKey>,
    string | undefined
  >({
    queryKey: roomMessagesQueryKey(slug),
    queryFn: ({ pageParam }) => chatApi.listMessages(slug, pageParam, 30),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.nextCursor ?? undefined) : undefined,
    enabled: slug.length > 0,
    staleTime: 15 * 1000,
  });
}

export function appendMessageToCache(
  oldData: InfiniteData<MessagesPage> | undefined,
  incoming: MessageDTO
): InfiniteData<MessagesPage> {
  if (!oldData || oldData.pages.length === 0) {
    return {
      pages: [{ messages: [incoming], nextCursor: null, hasMore: false }],
      pageParams: [undefined],
    };
  }

  const nextPages = oldData.pages.map((page, index) => {
    // Deduplicate optimistic echo by clientTempId or real ID
    const matchIndex = page.messages.findIndex(
      (msg) =>
        msg.id === incoming.id ||
        (incoming.clientTempId && msg.clientTempId === incoming.clientTempId)
    );

    if (matchIndex !== -1) {
      const updated = [...page.messages];
      updated[matchIndex] = { ...incoming, isOptimistic: false };
      return { ...page, messages: updated };
    }

    if (index === 0) {
      return {
        ...page,
        messages: [...page.messages, incoming],
      };
    }

    return page;
  });

  // Ensure incoming message isn't duplicated if it replaced an optimistic row in a later page
  const alreadyExists = nextPages.some((page) =>
    page.messages.some(
      (msg) =>
        msg.id === incoming.id ||
        (incoming.clientTempId && msg.clientTempId === incoming.clientTempId)
    )
  );

  if (!alreadyExists) {
    const first = nextPages[0];
    nextPages[0] = {
      ...first,
      messages: [...first.messages, incoming],
    };
  }

  return { ...oldData, pages: nextPages };
}

export function removeMessageFromCache(
  oldData: InfiniteData<MessagesPage> | undefined,
  messageId: string
): InfiniteData<MessagesPage> | undefined {
  if (!oldData) return oldData;

  return {
    ...oldData,
    pages: oldData.pages.map((page) => ({
      ...page,
      messages: page.messages.filter((msg) => msg.id !== messageId),
    })),
  };
}

export function useDeleteMessageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: string) => chatApi.deleteMessage(messageId),
    onSuccess: (result) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(
        roomMessagesQueryKey(result.roomSlug),
        (old) => removeMessageFromCache(old, result.messageId)
      );
      toast.success("Message deleted");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not delete message"));
    },
  });
}
