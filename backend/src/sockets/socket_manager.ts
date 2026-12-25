import type http from "node:http";
import { Server, type Socket } from "socket.io";
import { envConfig } from "../config/env_config";
import { messageService } from "../features/messages/message_service";
import { RoomModel } from "../features/rooms/room_model";
import { statsService } from "../features/stats/stats_service";
import { AUTH_COOKIE_NAMES } from "../shared/constants/app_constants";
import type { AuthenticatedUser } from "../shared/types/express";
import { verifyAccessToken } from "../shared/utils/token_util";
import { socketSendMessageSchema } from "../shared/validators/message_validator";
import { roomSlugParamsSchema } from "../shared/validators/room_validator";

interface OnlineUserEntry {
  id: string;
  name: string;
  role: AuthenticatedUser["role"];
  socketCount: number;
}

interface AuthedSocket extends Socket {
  data: {
    user: AuthenticatedUser;
    roomsJoined: Set<string>; // set the unique value which is in string 
  };
}

const onlineUsers = new Map<string, OnlineUserEntry>();
const typingByRoom = new Map<string, Map<string, string>>(); // which user are typing in which room. outer map -> key -> room_slug, inner map -> key is userid and value -> user name.
let ioInstance: Server | null = null; // stores the server instance

function parseCookieHeader(
  cookieHeader: string | undefined,
  cookieName: string
): string | null {
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const [rawKey, ...rest] = pair.trim().split("=");
    if (rawKey === cookieName) {
      const value = rest.join("=");
      return value ? decodeURIComponent(value) : null;
    }
  }

  return null;
}

function extractSocketToken(socket: Socket): string | null {
  const cookieToken = parseCookieHeader(
    socket.handshake.headers.cookie,
    AUTH_COOKIE_NAMES.ACCESS_TOKEN
  );
  if (cookieToken) {
    return cookieToken;
  }

  const authToken = (socket.handshake.auth as { token?: unknown } | undefined)
    ?.token;
  if (typeof authToken === "string" && authToken.trim().length > 0) {
    return authToken.trim();
  }

  const authHeader = socket.handshake.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    return bearer.length > 0 ? bearer : null;
  }

  return null;
}

// get the user list of online user
function getOnlineUsersList() {
  return Array.from(onlineUsers.values()).map(({ id, name, role }) => ({
    id,
    name,
    role,
  }));
}

// broadcast online presence update to all clients
function emitPresenceUpdate(): void {
  if (!ioInstance) return;
  const users = getOnlineUsersList();
  ioInstance.emit("presence:update", {
    onlineCount: users.length,
    users,
  });
}

// show the typing status in real time to the all clients
function emitTypingUpdate(slug: string): void {
  if (!ioInstance) return;
  const roomTyping = typingByRoom.get(slug);
  const users = roomTyping
    ? Array.from(roomTyping.entries()).map(([id, name]) => ({ id, name }))
    : [];

  ioInstance.to(slug).emit("typing:update", { slug, users });
}

// clear the typing status of a user in a room
function clearUserTypingInRoom(slug: string, userId: string): void {
  const roomTyping = typingByRoom.get(slug);
  if (!roomTyping || !roomTyping.has(userId)) return;

  roomTyping.delete(userId);
  if (roomTyping.size === 0) {
    typingByRoom.delete(slug);
  }
  emitTypingUpdate(slug);
}

// fetches the updated stats from the database and broadcasts it to all connected clients
export async function broadcastStatsUpdate(): Promise<void> {
  if (!ioInstance) return;
  try {
    const stats = await statsService.getOverviewStats();
    ioInstance.emit("stats:updated", stats);
  } catch (error) {
    console.error("[Socket] Failed to broadcast stats:", error);
  }
}

// broadcast message deletion to all clients in the room
export function broadcastMessageDeleted(slug: string, messageId: string): void {
  if (!ioInstance) return;
  ioInstance.to(slug).emit("message:deleted", { messageId, slug });
}

export function broadcastNewMessage(slug: string, message: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(slug).emit("message:new", message);
}

export function getOnlineUsersCount(): number {
  return onlineUsers.size;
}

// initialize the socket server
export function initSocketServer(httpServer: http.Server): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: envConfig.CLIENT_URL,
      credentials: true,
    },
  });

  ioInstance = io;
  statsService.registerOnlineCountProvider(getOnlineUsersCount);

  io.use((socket, next) => {
    const token = extractSocketToken(socket);

    if (!token) {
      next(new Error("Authentication required"));
      return;
    }

    try {
      const payload = verifyAccessToken(token);
      (socket as AuthedSocket).data.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
        role: payload.role,
        isEmailVerified: payload.isEmailVerified,
      };
      (socket as AuthedSocket).data.roomsJoined = new Set<string>();
      next();
    } catch {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (rawSocket: Socket) => {
    const socket = rawSocket as AuthedSocket;
    const { user } = socket.data;

    const existing = onlineUsers.get(user.id);
    if (existing) {
      existing.socketCount += 1;
    } else {
      onlineUsers.set(user.id, {
        id: user.id,
        name: user.name,
        role: user.role,
        socketCount: 1,
      });
    }

    emitPresenceUpdate();
    void broadcastStatsUpdate();

    socket.on("room:join", async (rawPayload: unknown) => {
      const parsed = roomSlugParamsSchema.safeParse(rawPayload);
      if (!parsed.success) {
        socket.emit("error:event", {
          message: "Invalid room slug",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const { slug } = parsed.data;
      const roomExists = await RoomModel.findOne({ slug })
        .select("_id")
        .lean();

      if (!roomExists) {
        socket.emit("error:event", {
          message: "Chat room not found",
          code: "ROOM_NOT_FOUND",
        });
        return;
      }

      if (!socket.data.roomsJoined.has(slug)) {
        await socket.join(slug);
        socket.data.roomsJoined.add(slug);

        socket.to(slug).emit("user:joined", {
          user: { id: user.id, name: user.name, role: user.role },
          slug,
          timestamp: new Date().toISOString(),
        });
      }
    });

    socket.on("room:leave", async (rawPayload: unknown) => {
      const parsed = roomSlugParamsSchema.safeParse(rawPayload);
      if (!parsed.success) return;

      const { slug } = parsed.data;
      if (socket.data.roomsJoined.has(slug)) {
        await socket.leave(slug);
        socket.data.roomsJoined.delete(slug);
        clearUserTypingInRoom(slug, user.id);

        socket.to(slug).emit("user:left", {
          user: { id: user.id, name: user.name },
          slug,
          timestamp: new Date().toISOString(),
        });
      }
    });

    socket.on("message:send", async (rawPayload: unknown) => {
      const parsed = socketSendMessageSchema.safeParse(rawPayload);
      if (!parsed.success) {
        socket.emit("error:event", {
          message: "Invalid message payload",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      try {
        const message = await messageService.createMessage(
          parsed.data.slug,
          {
            content: parsed.data.content,
            clientTempId: parsed.data.clientTempId,
          },
          { id: user.id, name: user.name }
        );

        clearUserTypingInRoom(parsed.data.slug, user.id);
        io.to(parsed.data.slug).emit("message:new", message);
        void broadcastStatsUpdate();
      } catch (error) {
        socket.emit("error:event", {
          message:
            error instanceof Error ? error.message : "Failed to send message",
          code: "MESSAGE_SEND_FAILED",
        });
      }
    });

    socket.on("typing:start", (rawPayload: unknown) => {
      const parsed = roomSlugParamsSchema.safeParse(rawPayload);
      if (!parsed.success) return;

      const { slug } = parsed.data;
      let roomTyping = typingByRoom.get(slug);
      if (!roomTyping) {
        roomTyping = new Map<string, string>();
        typingByRoom.set(slug, roomTyping);
      }

      if (!roomTyping.has(user.id)) {
        roomTyping.set(user.id, user.name);
        emitTypingUpdate(slug);
      }
    });

    socket.on("typing:stop", (rawPayload: unknown) => {
      const parsed = roomSlugParamsSchema.safeParse(rawPayload);
      if (!parsed.success) return;

      clearUserTypingInRoom(parsed.data.slug, user.id);
    });

    socket.on("disconnect", () => {
      for (const slug of socket.data.roomsJoined) {
        clearUserTypingInRoom(slug, user.id);
        socket.to(slug).emit("user:left", {
          user: { id: user.id, name: user.name },
          slug,
          timestamp: new Date().toISOString(),
        });
      }
      socket.data.roomsJoined.clear();

      const entry = onlineUsers.get(user.id);
      if (entry) {
        entry.socketCount -= 1;
        if (entry.socketCount <= 0) {
          onlineUsers.delete(user.id);
        }
      }

      emitPresenceUpdate();
      void broadcastStatsUpdate();
    });
  });

  return io;
}

export async function closeSocketServer(): Promise<void> {
  if (!ioInstance) return;
  await new Promise<void>((resolve) => {
    ioInstance?.close(() => resolve());
  });
  ioInstance = null;
  onlineUsers.clear();
  typingByRoom.clear();
}
