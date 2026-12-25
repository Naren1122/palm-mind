import mongoose from "mongoose";
import {
  CACHE_KEYS,
  type UserRole,
} from "../../shared/constants/app_constants";
import { cacheService } from "../../shared/services/cache_service";
import { AppError } from "../../shared/utils/app_error";
import { generateSlug } from "../../shared/utils/slug_util";
import type { CreateRoomInput } from "../../shared/validators/room_validator";
import { MessageModel } from "../messages/message_model";
import { UserModel } from "../users/user_model";
import {
  type DirectPeerDTO,
  ROOM_TYPES,
  type RoomDTO,
  RoomModel,
  isRoomMember,
  isRoomPending,
  toRoomDTO,
} from "./room_model";

interface RoomMessageCountAggregation {
  _id: mongoose.Types.ObjectId;
  count: number;
}

export interface RoomMembersResult {
  room: {
    id: string;
    name: string;
    slug: string;
    isDefault: boolean;
  };
  members: DirectPeerDTO[];
  pendingRequests: DirectPeerDTO[];
}

async function invalidateRoomCaches(): Promise<void> {
  await Promise.all([
    cacheService.del(CACHE_KEYS.ROOMS_LIST),
    cacheService.del(CACHE_KEYS.STATS_OVERVIEW),
  ]);
}

function buildDirectKey(userA: string, userB: string): string {
  return [userA, userB].sort().join(":");
}

async function loadUsersMap(
  userIds: string[]
): Promise<Map<string, DirectPeerDTO>> {
  const uniqueIds = Array.from(new Set(userIds));
  if (uniqueIds.length === 0) return new Map();

  const users = await UserModel.find({ _id: { $in: uniqueIds } })
    .select("_id name email role")
    .lean();

  return new Map(
    users.map((u) => [
      u._id.toString(),
      { id: u._id.toString(), name: u.name, email: u.email, role: u.role },
    ])
  );
}

export async function listRoomsForUser(
  currentUserId: string,
  currentUserRole: UserRole
): Promise<RoomDTO[]> {
  const userObjectId = new mongoose.Types.ObjectId(currentUserId);

  // Return all group rooms + only direct rooms belonging to this user
  const [rooms, countRows] = await Promise.all([
    RoomModel.find({
      $or: [
        { roomType: { $ne: ROOM_TYPES.DIRECT } },
        { roomType: ROOM_TYPES.DIRECT, members: userObjectId },
      ],
    })
      .sort({ roomType: 1, isDefault: -1, createdAt: 1 })
      .lean(),
    MessageModel.aggregate<RoomMessageCountAggregation>([
      { $group: { _id: "$room", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map<string, number>(
    countRows.map((row) => [row._id.toString(), row.count])
  );

  // Batch load peer user profiles for all direct rooms (zero N+1)
  const peerIds: string[] = [];
  for (const room of rooms) {
    if (room.roomType === ROOM_TYPES.DIRECT) {
      const peerId = (room.members ?? [])
        .map((id) => id.toString())
        .find((id) => id !== currentUserId);
      if (peerId) peerIds.push(peerId);
    }
  }
  const peerMap = await loadUsersMap(peerIds);

  return rooms.map((room) => {
    let peerUser: DirectPeerDTO | undefined;
    if (room.roomType === ROOM_TYPES.DIRECT) {
      const peerId = (room.members ?? [])
        .map((id) => id.toString())
        .find((id) => id !== currentUserId);
      if (peerId) peerUser = peerMap.get(peerId);
    }

    return toRoomDTO(room, {
      messageCount: countMap.get(room._id.toString()) ?? 0,
      currentUserId,
      currentUserRole,
      peerUser,
    });
  });
}

export async function getRoomBySlugForUser(
  slug: string,
  currentUserId: string,
  currentUserRole: UserRole
): Promise<RoomDTO> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug }).lean();

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  if (
    room.roomType === ROOM_TYPES.DIRECT &&
    !isRoomMember(room, currentUserId)
  ) {
    throw new AppError(
      "You do not have access to this conversation",
      403,
      "FORBIDDEN"
    );
  }

  const messageCount = await MessageModel.countDocuments({ room: room._id });

  let peerUser: DirectPeerDTO | undefined;
  if (room.roomType === ROOM_TYPES.DIRECT) {
    const peerId = (room.members ?? [])
      .map((id) => id.toString())
      .find((id) => id !== currentUserId);
    if (peerId) {
      const peerMap = await loadUsersMap([peerId]);
      peerUser = peerMap.get(peerId);
    }
  }

  return toRoomDTO(room, {
    messageCount,
    currentUserId,
    currentUserRole,
    peerUser,
  });
}

export async function createRoom(
  input: CreateRoomInput,
  createdByUserId: string,
  creatorRole: UserRole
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

  const creatorObjectId = new mongoose.Types.ObjectId(createdByUserId);

  const room = await RoomModel.create({
    name: input.name,
    slug,
    description: input.description,
    roomType: ROOM_TYPES.GROUP,
    createdBy: creatorObjectId,
    isDefault: false,
    members: [creatorObjectId],
    pendingRequests: [],
  });

  await invalidateRoomCaches();

  return toRoomDTO(room, {
    messageCount: 0,
    currentUserId: createdByUserId,
    currentUserRole: creatorRole,
  });
}

export async function getOrCreateDirectRoom(
  currentUserId: string,
  currentUserRole: UserRole,
  targetUserId: string
): Promise<RoomDTO> {
  if (currentUserId === targetUserId) {
    throw new AppError(
      "You cannot start a direct conversation with yourself",
      400,
      "INVALID_DIRECT_TARGET"
    );
  }

  const targetUser = await UserModel.findById(targetUserId)
    .select("_id name email role")
    .lean();

  if (!targetUser) {
    throw new AppError("Target user not found", 404, "USER_NOT_FOUND");
  }

  const directKey = buildDirectKey(currentUserId, targetUserId);
  const existing = await RoomModel.findOne({ directKey }).lean();

  const peerUser: DirectPeerDTO = {
    id: targetUser._id.toString(),
    name: targetUser.name,
    email: targetUser.email,
    role: targetUser.role,
  };

  if (existing) {
    const messageCount = await MessageModel.countDocuments({
      room: existing._id,
    });
    return toRoomDTO(existing, {
      messageCount,
      currentUserId,
      currentUserRole,
      peerUser,
    });
  }

  const [idA, idB] = [currentUserId, targetUserId].sort();
  const slug = `dm-${idA.slice(-8)}-${idB.slice(-8)}`;

  const room = await RoomModel.create({
    name: `DM ${peerUser.name}`,
    slug,
    description: "Private 1-to-1 conversation",
    roomType: ROOM_TYPES.DIRECT,
    directKey,
    createdBy: new mongoose.Types.ObjectId(currentUserId),
    isDefault: false,
    members: [
      new mongoose.Types.ObjectId(currentUserId),
      new mongoose.Types.ObjectId(targetUserId),
    ],
    pendingRequests: [],
  });

  return toRoomDTO(room, {
    messageCount: 0,
    currentUserId,
    currentUserRole,
    peerUser,
  });
}

export async function requestJoinRoom(
  slug: string,
  userId: string,
  userRole: UserRole
): Promise<RoomDTO> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug });

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  if (room.roomType === ROOM_TYPES.DIRECT) {
    throw new AppError(
      "Cannot request to join a private direct conversation",
      400,
      "INVALID_ROOM_TYPE"
    );
  }

  if (room.isDefault || userRole === "admin" || isRoomMember(room, userId)) {
    return toRoomDTO(room, { currentUserId: userId, currentUserRole: userRole });
  }

  if (!isRoomPending(room, userId)) {
    room.pendingRequests.push(new mongoose.Types.ObjectId(userId));
    await room.save();
  }

  return toRoomDTO(room, { currentUserId: userId, currentUserRole: userRole });
}

export async function leaveRoom(
  slug: string,
  userId: string,
  userRole: UserRole
): Promise<RoomDTO> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug });

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  if (room.isDefault) {
    throw new AppError(
      "You cannot leave the default #general room",
      400,
      "DEFAULT_ROOM_PROTECTED"
    );
  }

  if (room.roomType === ROOM_TYPES.DIRECT) {
    throw new AppError(
      "You cannot leave a direct conversation",
      400,
      "INVALID_ROOM_TYPE"
    );
  }

  room.members = room.members.filter((id) => id.toString() !== userId);
  room.pendingRequests = room.pendingRequests.filter(
    (id) => id.toString() !== userId
  );
  await room.save();

  return toRoomDTO(room, { currentUserId: userId, currentUserRole: userRole });
}

export async function getRoomMembersAndRequests(
  slug: string
): Promise<RoomMembersResult> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug }).lean();

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  const memberIds = (room.members ?? []).map((id) => id.toString());
  const pendingIds = (room.pendingRequests ?? []).map((id) => id.toString());
  const usersMap = await loadUsersMap([...memberIds, ...pendingIds]);

  return {
    room: {
      id: room._id.toString(),
      name: room.name,
      slug: room.slug,
      isDefault: room.isDefault,
    },
    members: memberIds
      .map((id) => usersMap.get(id))
      .filter((u): u is DirectPeerDTO => Boolean(u)),
    pendingRequests: pendingIds
      .map((id) => usersMap.get(id))
      .filter((u): u is DirectPeerDTO => Boolean(u)),
  };
}

export async function approveJoinRequest(
  slug: string,
  targetUserId: string
): Promise<RoomMembersResult> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug });

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  room.pendingRequests = room.pendingRequests.filter(
    (id) => id.toString() !== targetUserId
  );

  if (!isRoomMember(room, targetUserId)) {
    room.members.push(new mongoose.Types.ObjectId(targetUserId));
  }

  await room.save();
  return getRoomMembersAndRequests(normalizedSlug);
}

export async function rejectJoinRequest(
  slug: string,
  targetUserId: string
): Promise<RoomMembersResult> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug });

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  room.pendingRequests = room.pendingRequests.filter(
    (id) => id.toString() !== targetUserId
  );
  await room.save();

  return getRoomMembersAndRequests(normalizedSlug);
}

export async function removeRoomMember(
  slug: string,
  targetUserId: string
): Promise<RoomMembersResult> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug });

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  if (room.roomType === ROOM_TYPES.DIRECT) {
    throw new AppError(
      "Cannot remove members from a direct conversation",
      400,
      "INVALID_ROOM_TYPE"
    );
  }

  room.members = room.members.filter((id) => id.toString() !== targetUserId);
  await room.save();

  return getRoomMembersAndRequests(normalizedSlug);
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
  listRoomsForUser,
  getRoomBySlugForUser,
  createRoom,
  getOrCreateDirectRoom,
  requestJoinRoom,
  leaveRoom,
  getRoomMembersAndRequests,
  approveJoinRequest,
  rejectJoinRequest,
  removeRoomMember,
  deleteRoomBySlug,
};
