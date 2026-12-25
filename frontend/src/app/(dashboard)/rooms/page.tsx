import type { Metadata } from "next";
import { RoomsDirectoryView } from "@/features/rooms/components/RoomsDirectoryView";

export const instant = false;

export const metadata: Metadata = {
  title: "Rooms — PalmPulse",
};

export default function RoomsPage() {
  return <RoomsDirectoryView />;
}
