import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSplitLayout } from "@/features/auth/components/AuthSplitLayout";
import { VerifyEmailCard } from "@/features/auth/components/VerifyEmailCard";

export const metadata: Metadata = {
  title: "Verify email — PalmPulse",
};

export default function VerifyEmailPage() {
  return (
    <AuthSplitLayout
      title="Email verification"
      description="Confirming your email address for your PalmPulse account."
    >
      <Suspense
        fallback={
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }
      >
        <VerifyEmailCard />
      </Suspense>
    </AuthSplitLayout>
  );
}
