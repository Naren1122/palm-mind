import { apiClient } from "@/lib/api_client";
import type { ApiResponse } from "@/types/api_types";
import type { MessageDTO, MessagesPage } from "./chat_types";

export async function listRoomMessagesRequest(
  slug: string,
  cursor?: string,
  limit = 30
): Promise<MessagesPage> {
  const { data } = await apiClient.get<ApiResponse<MessagesPage>>(
    `/rooms/${encodeURIComponent(slug)}/messages`,
    {
      params: {
        limit,
        ...(cursor ? { cursor } : {}),
      },
    }
  );
  return data.data;
}

export async function deleteMessageRequest(
  messageId: string
): Promise<{ messageId: string; roomSlug: string }> {
  const { data } = await apiClient.delete<
    ApiResponse<{ messageId: string; roomSlug: string }>
  >(`/messages/${encodeURIComponent(messageId)}`);
  return data.data;
}

export async function sendMessageRestRequest(
  slug: string,
  content: string,
  clientTempId?: string
): Promise<MessageDTO> {
  const { data } = await apiClient.post<ApiResponse<{ message: MessageDTO }>>(
    `/rooms/${encodeURIComponent(slug)}/messages`,
    { content, ...(clientTempId ? { clientTempId } : {}) }
  );
  return data.data.message;
}

export const chatApi = {
  listMessages: listRoomMessagesRequest,
  sendMessageRest: sendMessageRestRequest,
  deleteMessage: deleteMessageRequest,
};
