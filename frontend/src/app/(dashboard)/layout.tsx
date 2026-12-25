import { Loader2 } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

// Dashboard routes are auth-gated on the client before rendering children
export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
