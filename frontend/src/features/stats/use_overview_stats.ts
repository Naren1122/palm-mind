"use client";

import { useQuery } from "@tanstack/react-query";
import { statsApi } from "./stats_api";

export const STATS_QUERY_KEY = ["stats", "overview"] as const;

export function useOverviewStats() {
  return useQuery({
    queryKey: STATS_QUERY_KEY,
    queryFn: () => statsApi.getOverview(),
    staleTime: 30 * 1000,
  });
}

