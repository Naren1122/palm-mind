import type { UserRole } from "@/types/api_types";

export type MessageType = "text" | "system";

export interface MessageDTO {
  id: string;
  roomId: string;
  roomSlug: string;
  senderId: string | null;
  senderName: string;
  content: string;
  type: MessageType;
  clientTempId?: string;
  createdAt: string;
  updatedAt: string;
  isOptimistic?: boolean;
}

export interface MessagesPage {
  messages: MessageDTO[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface OnlineUser {
  id: string;
  name: string;
  role: UserRole;
}

export interface TypingUser {
  id: string;
  name: string;
}

export interface UserRoomEventPayload {
  user: {
    id: string;
    name: string;
    role?: UserRole;
  };
  slug: string;
  timestamp: string;
}
