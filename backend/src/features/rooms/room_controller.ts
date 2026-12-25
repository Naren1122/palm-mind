import type { Request, Response } from "express";
import { AppError } from "../../shared/utils/app_error";
import { broadcastStatsUpdate } from "../../sockets/socket_manager";
import type {
  CreateRoomInput,
  RoomSlugParams,
} from "../../shared/validators/room_validator";
import { roomService } from "./room_service";

export async function listRooms(_req: Request, res: Response): Promise<void> {
  const rooms = await roomService.listRooms();

  res.status(200).json({
    success: true,
    message: "Rooms fetched successfully",
    data: { rooms },
  });
}

export async function getRoom(req: Request, res: Response): Promise<void> {
  const { slug } = req.params as unknown as RoomSlugParams; // slug nikalera any bina type-safe dinxa.
  const room = await roomService.getRoomBySlug(slug);

  res.status(200).json({
    success: true,
    message: "Room fetched successfully",
    data: { room },
  });
}

export async function createRoom(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const input = req.body as CreateRoomInput;
  const room = await roomService.createRoom(input, req.user.id);
  void broadcastStatsUpdate();

  res.status(201).json({
    success: true,
    message: "Room created successfully",
    data: { room },
  });
}

export async function deleteRoom(req: Request, res: Response): Promise<void> {
  const { slug } = req.params as unknown as RoomSlugParams;
  await roomService.deleteRoomBySlug(slug);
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
  deleteRoom,
};
