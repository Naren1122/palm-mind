import type { Request, Response } from "express";
import { AppError } from "../../shared/utils/app_error";
import type {
  CreateDirectRoomInput,
  CreateRoomInput,
  RoomMemberParams,
  RoomSlugParams,
} from "../../shared/validators/room_validator";
import {
  broadcastRoomMembershipUpdate,
  broadcastStatsUpdate,
} from "../../sockets/socket_manager";
import { roomService } from "./room_service";

function requireUser(req: Request) {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }
  return req.user;
}

export async function listRooms(req: Request, res: Response): Promise<void> {
  const user = requireUser(req);
  const rooms = await roomService.listRoomsForUser(user.id, user.role);

  res.status(200).json({
    success: true,
    message: "Rooms fetched successfully",
    data: { rooms },
  });
}

export async function getRoom(req: Request, res: Response): Promise<void> {
  const user = requireUser(req);
  const { slug } = req.params as unknown as RoomSlugParams;
  const room = await roomService.getRoomBySlugForUser(slug, user.id, user.role);

  res.status(200).json({
    success: true,
    message: "Room fetched successfully",
    data: { room },
  });
}

export async function createRoom(req: Request, res: Response): Promise<void> {
  const user = requireUser(req);
  const input = req.body as CreateRoomInput;
  const room = await roomService.createRoom(input, user.id, user.role);
  broadcastRoomMembershipUpdate(room.slug);
  void broadcastStatsUpdate();

  res.status(201).json({
    success: true,
    message: "Room created successfully",
    data: { room },
  });
}

export async function createDirectRoom(
  req: Request,
  res: Response
): Promise<void> {
  const user = requireUser(req);
  const { targetUserId } = req.body as CreateDirectRoomInput;
  const room = await roomService.getOrCreateDirectRoom(
    user.id,
    user.role,
    targetUserId
  );
  broadcastRoomMembershipUpdate(room.slug);

  res.status(200).json({
    success: true,
    message: "Direct conversation ready",
    data: { room },
  });
}

export async function requestJoinRoom(
  req: Request,
  res: Response
): Promise<void> {
  const user = requireUser(req);
  const { slug } = req.params as unknown as RoomSlugParams;
  const room = await roomService.requestJoinRoom(slug, user.id, user.role);
  broadcastRoomMembershipUpdate(room.slug);

  res.status(200).json({
    success: true,
    message: "Join request submitted for admin approval",
    data: { room },
  });
}

export async function leaveRoom(req: Request, res: Response): Promise<void> {
  const user = requireUser(req);
  const { slug } = req.params as unknown as RoomSlugParams;
  const room = await roomService.leaveRoom(slug, user.id, user.role);
  broadcastRoomMembershipUpdate(room.slug);

  res.status(200).json({
    success: true,
    message: "You left the room",
    data: { room },
  });
}

export async function getRoomMembers(
  req: Request,
  res: Response
): Promise<void> {
  const { slug } = req.params as unknown as RoomSlugParams;
  const result = await roomService.getRoomMembersAndRequests(slug);

  res.status(200).json({
    success: true,
    message: "Room members fetched successfully",
    data: result,
  });
}

export async function approveJoinRequest(
  req: Request,
  res: Response
): Promise<void> {
  const { slug, userId } = req.params as unknown as RoomMemberParams;
  const result = await roomService.approveJoinRequest(slug, userId);
  broadcastRoomMembershipUpdate(slug);

  res.status(200).json({
    success: true,
    message: "Join request approved",
    data: result,
  });
}

export async function rejectJoinRequest(
  req: Request,
  res: Response
): Promise<void> {
  const { slug, userId } = req.params as unknown as RoomMemberParams;
  const result = await roomService.rejectJoinRequest(slug, userId);
  broadcastRoomMembershipUpdate(slug);

  res.status(200).json({
    success: true,
    message: "Join request rejected",
    data: result,
  });
}

export async function removeRoomMember(
  req: Request,
  res: Response
): Promise<void> {
  const { slug, userId } = req.params as unknown as RoomMemberParams;
  const result = await roomService.removeRoomMember(slug, userId);
  broadcastRoomMembershipUpdate(slug);

  res.status(200).json({
    success: true,
    message: "Member removed from room",
    data: result,
  });
}

export async function deleteRoom(req: Request, res: Response): Promise<void> {
  const { slug } = req.params as unknown as RoomSlugParams;
  await roomService.deleteRoomBySlug(slug);
  broadcastRoomMembershipUpdate(slug);
  void broadcastStatsUpdate();

  res.status(200).json({
    success: true,
    message: "Room deleted successfully",
    data: null,
  });
}

export const roomController = {
  listRooms,
  getRoom,
  createRoom,
  createDirectRoom,
  requestJoinRoom,
  leaveRoom,
  getRoomMembers,
  approveJoinRequest,
  rejectJoinRequest,
  removeRoomMember,
  deleteRoom,
};
