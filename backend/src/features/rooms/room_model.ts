import mongoose, { type Document, Schema } from "mongoose";
import type { UserRole } from "../../shared/constants/app_constants";

export const ROOM_TYPES = {
  GROUP: "group",
  DIRECT: "direct",
} as const;

export type RoomType = (typeof ROOM_TYPES)[keyof typeof ROOM_TYPES];
export type RoomMembershipStatus = "joined" | "pending" | "none";

export interface DirectPeerDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface IRoom extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  roomType: RoomType;
  directKey?: string;
  createdBy: mongoose.Types.ObjectId;
  isDefault: boolean;
  members: mongoose.Types.ObjectId[];
  pendingRequests: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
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

const roomSchema = new Schema<IRoom>(
  {
    name: {
      type: String,
      required: [true, "Room name is required"],
      trim: true,
      minlength: [2, "Room name must be at least 2 characters"],
      maxlength: [80, "Room name cannot exceed 80 characters"],
    },
    slug: {
      type: String,
      required: [true, "Room slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"],
      default: "",
    },
    roomType: {
      type: String,
      enum: Object.values(ROOM_TYPES),
      default: ROOM_TYPES.GROUP,
    },
    // Sorted pair key "<idA>:<idB>" guarantees exactly one DM room per user pair
    directKey: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    members: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    pendingRequests: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

roomSchema.index({ roomType: 1, createdAt: 1 });
roomSchema.index({ members: 1 });
roomSchema.index({ directKey: 1 }, { unique: true, sparse: true });

export function isRoomMember(
  room: Pick<IRoom, "members">,
  userId: string
): boolean {
  return (room.members ?? []).some((id) => id.toString() === userId);
}

export function isRoomPending(
  room: Pick<IRoom, "pendingRequests">,
  userId: string
): boolean {
  return (room.pendingRequests ?? []).some((id) => id.toString() === userId);
}

export function canUserAccessRoom(
  room: Pick<IRoom, "isDefault" | "roomType" | "members">,
  userId: string,
  userRole: UserRole
): boolean {
  if (room.roomType === ROOM_TYPES.DIRECT) {
    return isRoomMember(room, userId);
  }

  if (room.isDefault || userRole === "admin") {
    return true;
  }

  return isRoomMember(room, userId);
}

export function toRoomDTO(
  room: Pick<
    IRoom,
    | "_id"
    | "name"
    | "slug"
    | "description"
    | "roomType"
    | "createdBy"
    | "isDefault"
    | "members"
    | "pendingRequests"
    | "createdAt"
    | "updatedAt"
  >,
  options: {
    messageCount?: number;
    currentUserId?: string;
    currentUserRole?: UserRole;
    peerUser?: DirectPeerDTO;
  } = {}
): RoomDTO {
  const members = room.members ?? [];
  const pendingRequests = room.pendingRequests ?? [];
  const currentUserId = options.currentUserId;
  const currentUserRole = options.currentUserRole;

  let membershipStatus: RoomMembershipStatus = "none";
  if (room.roomType === ROOM_TYPES.GROUP && (room.isDefault || currentUserRole === "admin")) {
    membershipStatus = "joined";
  } else if (currentUserId && isRoomMember(room, currentUserId)) {
    membershipStatus = "joined";
  } else if (currentUserId && isRoomPending(room, currentUserId)) {
    membershipStatus = "pending";
  }

  return {
    id: room._id.toString(),
    name: options.peerUser ? options.peerUser.name : room.name,
    slug: room.slug,
    description: room.description,
    roomType: room.roomType ?? ROOM_TYPES.GROUP,
    createdBy: room.createdBy.toString(),
    isDefault: room.isDefault,
    messageCount: options.messageCount ?? 0,
    memberCount: members.length,
    pendingCount: currentUserRole === "admin" ? pendingRequests.length : 0,
    membershipStatus,
    ...(options.peerUser ? { peerUser: options.peerUser } : {}),
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
  };
}

export const RoomModel = mongoose.model<IRoom>("Room", roomSchema);
