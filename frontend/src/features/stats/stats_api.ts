import { apiClient } from "@/lib/api_client";
import type { ApiResponse } from "@/types/api_types";
import type { OverviewStats } from "./stats_types";

export async function getOverviewStatsRequest(): Promise<OverviewStats> {
  const { data } = await apiClient.get<ApiResponse<{ stats: OverviewStats }>>(
    "/stats/overview"
  );
  return data.data.stats;
}

export const statsApi = {
  getOverview: getOverviewStatsRequest,
};

