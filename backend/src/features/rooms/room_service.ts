import mongoose from "mongoose";
import {
  CACHE_KEYS,
  CACHE_TTL_SECONDS,
} from "../../shared/constants/app_constants";
import { cacheService } from "../../shared/services/cache_service";
import { AppError } from "../../shared/utils/app_error";
import { generateSlug } from "../../shared/utils/slug_util";
import type { CreateRoomInput } from "../../shared/validators/room_validator";
import { MessageModel } from "../messages/message_model";
import { type RoomDTO, RoomModel, toRoomDTO } from "./room_model";

interface RoomMessageCountAggregation {
  _id: mongoose.Types.ObjectId;
  count: number;
}

async function invalidateRoomCaches(): Promise<void> {
  await Promise.all([
    cacheService.del(CACHE_KEYS.ROOMS_LIST),
    cacheService.del(CACHE_KEYS.STATS_OVERVIEW),
  ]);
}

export async function listRooms(): Promise<RoomDTO[]> {
  const cached = await cacheService.get<RoomDTO[]>(CACHE_KEYS.ROOMS_LIST);
  if (cached) {
    return cached;
  }

  // Parallel queries + single $group aggregation to avoid N+1 message counting
  const [rooms, countRows] = await Promise.all([
    RoomModel.find().sort({ isDefault: -1, createdAt: 1 }).lean(),
    MessageModel.aggregate<RoomMessageCountAggregation>([
      { $group: { _id: "$room", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map<string, number>(
    countRows.map((row) => [row._id.toString(), row.count])
  );

  const result = rooms.map((room) =>
    toRoomDTO(room, countMap.get(room._id.toString()) ?? 0)
  );

  await cacheService.set(
    CACHE_KEYS.ROOMS_LIST,
    result,
    CACHE_TTL_SECONDS.ROOMS_LIST
  );

  return result;
}

//finds the chatroom using slug and count total message in that room.
export async function getRoomBySlug(slug: string): Promise<RoomDTO> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug }).lean();

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  const messageCount = await MessageModel.countDocuments({ room: room._id });
  return toRoomDTO(room, messageCount);
}

export async function createRoom(
  input: CreateRoomInput,
  createdByUserId: string
): Promise<RoomDTO> {
  const slug = generateSlug(input.name);

  if (!slug) {
    throw new AppError(
      "Room name must contain alphanumeric characters",
      400,
      "INVALID_ROOM_NAME"
    );
  }

  const existing = await RoomModel.findOne({ slug }).select("_id").lean();
  if (existing) {
    throw new AppError(
      `A room with slug "${slug}" already exists`,
      409,
      "ROOM_ALREADY_EXISTS"
    );
  }

  const room = await RoomModel.create({
    name: input.name,
    slug,
    description: input.description,
    createdBy: new mongoose.Types.ObjectId(createdByUserId),
    isDefault: false,
  });

  await invalidateRoomCaches();

  return toRoomDTO(room, 0);
}

export async function deleteRoomBySlug(slug: string): Promise<void> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug })
    .select("_id isDefault")
    .lean();

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  if (room.isDefault) {
    throw new AppError(
      "Default rooms cannot be deleted",
      400,
      "DEFAULT_ROOM_PROTECTED"
    );
  }

  await Promise.all([
    MessageModel.deleteMany({ room: room._id }),
    RoomModel.findByIdAndDelete(room._id),
  ]);

  await invalidateRoomCaches();
}

export const roomService = {
  listRooms,
  getRoomBySlug,
  createRoom,
  deleteRoomBySlug,
};
