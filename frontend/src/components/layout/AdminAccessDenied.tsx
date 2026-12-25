import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface AdminAccessDeniedProps {
  message?: string;
}

export function AdminAccessDenied({
  message = "You do not have permission to view this page.",
}: AdminAccessDeniedProps) {
  return (
    <div className="p-6 sm:p-8">
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center space-y-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/12 text-destructive">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-semibold text-foreground">
          Admin access required
        </h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        <Link href="/chat/general">
          <Button className="mt-2 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover">
            Back to Chat
          </Button>
        </Link>
      </div>
    </div>
  );
}
