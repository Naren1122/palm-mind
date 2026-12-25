import type { Metadata } from "next";
import { UserTableView } from "@/features/users/components/UserTableView";

export const instant = false;

export const metadata: Metadata = {
  title: "User Management — PalmPulse",
};

export default function AdminUsersPage() {
  return <UserTableView />;
}
