import type { Metadata } from "next";
import { AdminDashboardView } from "@/features/stats/components/AdminDashboardView";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin Dashboard — PalmPulse",
};

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}
