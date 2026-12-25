import { apiClient } from "@/lib/api_client";
import type { ApiResponse } from "@/types/api_types";
import type {
  CreateRoomPayload,
  RoomDTO,
  RoomMembersResponse,
} from "./room_types";

export async function listRoomsRequest(): Promise<RoomDTO[]> {
  const { data } = await apiClient.get<ApiResponse<{ rooms: RoomDTO[] }>>(
    "/rooms"
  );
  return data.data.rooms;
}

export async function getRoomBySlugRequest(slug: string): Promise<RoomDTO> {
  const { data } = await apiClient.get<ApiResponse<{ room: RoomDTO }>>(
    `/rooms/${encodeURIComponent(slug)}`
  );
  return data.data.room;
}

export async function createRoomRequest(
  payload: CreateRoomPayload
): Promise<RoomDTO> {
  const { data } = await apiClient.post<ApiResponse<{ room: RoomDTO }>>(
    "/rooms",
    payload
  );
  return data.data.room;
}

export async function createDirectRoomRequest(
  targetUserId: string
): Promise<RoomDTO> {
  const { data } = await apiClient.post<ApiResponse<{ room: RoomDTO }>>(
    "/rooms/direct",
    { targetUserId }
  );
  return data.data.room;
}

export async function requestJoinRoomRequest(slug: string): Promise<RoomDTO> {
  const { data } = await apiClient.post<ApiResponse<{ room: RoomDTO }>>(
    `/rooms/${encodeURIComponent(slug)}/request-join`
  );
  return data.data.room;
}

export async function leaveRoomRequest(slug: string): Promise<RoomDTO> {
  const { data } = await apiClient.post<ApiResponse<{ room: RoomDTO }>>(
    `/rooms/${encodeURIComponent(slug)}/leave`
  );
  return data.data.room;
}

export async function getRoomMembersRequest(
  slug: string
): Promise<RoomMembersResponse> {
  const { data } = await apiClient.get<ApiResponse<RoomMembersResponse>>(
    `/rooms/${encodeURIComponent(slug)}/members`
  );
  return data.data;
}

export async function approveJoinRequestApi(
  slug: string,
  userId: string
): Promise<RoomMembersResponse> {
  const { data } = await apiClient.post<ApiResponse<RoomMembersResponse>>(
    `/rooms/${encodeURIComponent(slug)}/requests/${encodeURIComponent(userId)}/approve`
  );
  return data.data;
}

export async function rejectJoinRequestApi(
  slug: string,
  userId: string
): Promise<RoomMembersResponse> {
  const { data } = await apiClient.post<ApiResponse<RoomMembersResponse>>(
    `/rooms/${encodeURIComponent(slug)}/requests/${encodeURIComponent(userId)}/reject`
  );
  return data.data;
}

export async function removeRoomMemberApi(
  slug: string,
  userId: string
): Promise<RoomMembersResponse> {
  const { data } = await apiClient.delete<ApiResponse<RoomMembersResponse>>(
    `/rooms/${encodeURIComponent(slug)}/members/${encodeURIComponent(userId)}`
  );
  return data.data;
}

export async function deleteRoomRequest(slug: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(
    `/rooms/${encodeURIComponent(slug)}`
  );
}

export const roomApi = {
  list: listRoomsRequest,
  getBySlug: getRoomBySlugRequest,
  create: createRoomRequest,
  createDirect: createDirectRoomRequest,
  requestJoin: requestJoinRoomRequest,
  leave: leaveRoomRequest,
  getMembers: getRoomMembersRequest,
  approveRequest: approveJoinRequestApi,
  rejectRequest: rejectJoinRequestApi,
  removeMember: removeRoomMemberApi,
  delete: deleteRoomRequest,
};
