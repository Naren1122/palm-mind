import type { Metadata } from "next";
import { ProfileView } from "@/features/users/components/ProfileView";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile — PalmPulse",
};

export default function ProfilePage() {
  return <ProfileView />;
}
