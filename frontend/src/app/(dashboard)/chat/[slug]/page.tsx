import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatRoomView } from "@/features/chat/components/ChatRoomView";

export const instant = false;

export const metadata: Metadata = {
  title: "Chat — PalmPulse",
};

interface ChatSlugPageProps {
  params: Promise<{ slug: string }>;
}

async function ChatRoomLoader({ params }: ChatSlugPageProps) {
  const { slug } = await params;
  return <ChatRoomView slug={slug} />;
}

export default function ChatSlugPage({ params }: ChatSlugPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <ChatRoomLoader params={params} />
    </Suspense>
  );
}
