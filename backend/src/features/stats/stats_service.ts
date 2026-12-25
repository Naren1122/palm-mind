import {
  CACHE_KEYS,
  CACHE_TTL_SECONDS,
} from "../../shared/constants/app_constants";
import { cacheService } from "../../shared/services/cache_service";
import { MessageModel } from "../messages/message_model";
import { RoomModel } from "../rooms/room_model";
import { UserModel } from "../users/user_model";

export interface OverviewStatsDTO {
  totalUsers: number;
  totalMessages: number;
  totalRooms: number;
  onlineUsers: number;
}

type OnlineCountProvider = () => number;

let onlineCountProvider: OnlineCountProvider = () => 0;

export function registerOnlineCountProvider(
  provider: OnlineCountProvider
): void {
  onlineCountProvider = provider;
}

export async function getOverviewStats(): Promise<OverviewStatsDTO> {
  const cachedCounts = await cacheService.get<
    Omit<OverviewStatsDTO, "onlineUsers">
  >(CACHE_KEYS.STATS_OVERVIEW);

  if (cachedCounts) {
    return {
      ...cachedCounts,
      onlineUsers: onlineCountProvider(),
    };
  }

  // Run independent counts in parallel instead of sequentially
  const [totalUsers, totalMessages, totalRooms] = await Promise.all([
    UserModel.countDocuments(),
    MessageModel.countDocuments(),
    RoomModel.countDocuments({ roomType: { $ne: "direct" } }),
  ]);

  const counts = { totalUsers, totalMessages, totalRooms }; // short hand object properties.

  await cacheService.set(
    CACHE_KEYS.STATS_OVERVIEW,
    counts,
    CACHE_TTL_SECONDS.STATS_OVERVIEW
  );

  return {
    ...counts,
    onlineUsers: onlineCountProvider(),
  };
}

export const statsService = {
  getOverviewStats,
  registerOnlineCountProvider,
};
