import mongoose, { type Document, Schema } from "mongoose";

export const MESSAGE_TYPES = {
  TEXT: "text",
  SYSTEM: "system",
} as const;

export type MessageType = (typeof MESSAGE_TYPES)[keyof typeof MESSAGE_TYPES];

export interface IMessage extends Document {
  _id: mongoose.Types.ObjectId;
  room: mongoose.Types.ObjectId;
  roomSlug: string;
  sender?: mongoose.Types.ObjectId | null;
  senderName: string;
  content: string;
  type: MessageType;
  clientTempId?: string;
  createdAt: Date;
  updatedAt: Date;
}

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
}

const messageSchema = new Schema<IMessage>(
  {
    room: {
      type: Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    // Intentionally denormalized to avoid joining Room on every chat history read/emit
    roomSlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // Intentionally denormalized to eliminate extra User lookups (N+1 prevention)
    senderName: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },
    type: {
      type: String,
      enum: Object.values(MESSAGE_TYPES),
      default: MESSAGE_TYPES.TEXT,
    },
    // Optional client-generated UUID to deduplicate optimistic UI messages
    clientTempId: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

messageSchema.index({ room: 1, createdAt: -1 });
messageSchema.index({ roomSlug: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

export function toMessageDTO(
  message: Pick<
    IMessage,
    | "_id"
    | "room"
    | "roomSlug"
    | "sender"
    | "senderName"
    | "content"
    | "type"
    | "clientTempId"
    | "createdAt"
    | "updatedAt"
  >
): MessageDTO {
  return {
    id: message._id.toString(),
    roomId: message.room.toString(),
    roomSlug: message.roomSlug,
    senderId: message.sender ? message.sender.toString() : null,
    senderName: message.senderName,
    content: message.content,
    type: message.type,
    ...(message.clientTempId ? { clientTempId: message.clientTempId } : {}),
    createdAt: message.createdAt.toISOString(),
    updatedAt: message.updatedAt.toISOString(),
  };
}

export const MessageModel = mongoose.model<IMessage>("Message", messageSchema);
