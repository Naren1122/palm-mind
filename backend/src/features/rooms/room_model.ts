import mongoose, { type Document, Schema } from "mongoose";

export interface IRoom extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  createdBy: mongoose.Types.ObjectId;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoomDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdBy: string;
  isDefault: boolean;
  messageCount: number;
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
      maxlength: [60, "Room name cannot exceed 60 characters"],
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
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export function toRoomDTO(
  room: Pick<
    IRoom,
    | "_id"
    | "name"
    | "slug"
    | "description"
    | "createdBy"
    | "isDefault"
    | "createdAt"
    | "updatedAt"
  >,
  messageCount = 0
): RoomDTO {
  return {
    id: room._id.toString(),
    name: room.name,
    slug: room.slug,
    description: room.description,
    createdBy: room.createdBy.toString(),
    isDefault: room.isDefault,
    messageCount,
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
  };
}

export const RoomModel = mongoose.model<IRoom>("Room", roomSchema);
