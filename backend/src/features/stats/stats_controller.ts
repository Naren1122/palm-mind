import type { Request, Response } from "express";
import { statsService } from "./stats_service";

export async function getOverview(
  _req: Request,
  res: Response
): Promise<void> {
  const stats = await statsService.getOverviewStats();

  res.status(200).json({
    success: true,
    message: "Stats fetched successfully",
    data: { stats },
  });
}

export const statsController = {
  getOverview,
};
