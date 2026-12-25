import type { UserRole } from "@/types/api_types";

export type RoomType = "group" | "direct";
export type RoomMembershipStatus = "joined" | "pending" | "none";

export interface DirectPeerDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface RoomDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  roomType: RoomType;
  createdBy: string;
  isDefault: boolean;
  messageCount: number;
  memberCount: number;
  pendingCount: number;
  membershipStatus: RoomMembershipStatus;
  peerUser?: DirectPeerDTO;
  createdAt: string;
  updatedAt: string;
}

export interface RoomMembersResponse {
  room: {
    id: string;
    name: string;
    slug: string;
    isDefault: boolean;
  };
  members: DirectPeerDTO[];
  pendingRequests: DirectPeerDTO[];
}

export interface CreateRoomPayload {
  name: string;
  description?: string;
}
