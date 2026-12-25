"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Mail, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api_client";
import { authApi } from "../auth_api";
import { useAuthStore } from "../auth_store";
import { useAuth } from "../use_auth";

export function VerifyEmailCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const isPendingScreen = searchParams.get("pending") === "1";
  const pendingEmail = searchParams.get("email")?.trim() ?? "";
  const setUser = useAuthStore((state) => state.setUser);
  const { resendVerificationMutation } = useAuth();

  const { data, isLoading, isError, error, isSuccess } = useQuery({
    queryKey: ["auth", "verify-email", token],
    queryFn: () => authApi.verifyEmail(token),
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (isSuccess && data) {
      setUser(data.user);
      const timer = setTimeout(() => {
        router.replace("/chat/general");
      }, 1500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [data, isSuccess, router, setUser]);

  // Shown immediately after registration before the user clicks the email link
  if (!token && isPendingScreen) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-light text-primary">
          <Mail className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-foreground">
            Check your email to verify
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We sent a verification link
            {pendingEmail ? (
              <>
                {" "}
                to{" "}
                <span className="font-semibold text-foreground">
                  {pendingEmail}
                </span>
              </>
            ) : null}
            . Click the link to verify your account and enter PalmPulse.
          </p>
          <p className="text-[11px] text-text-muted">
            Running locally without Resend? Check your backend terminal log for
            the verification link.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {pendingEmail && (
            <Button
              type="button"
              variant="outline"
              disabled={resendVerificationMutation.isPending}
              onClick={() => resendVerificationMutation.mutate(pendingEmail)}
              className="w-full h-10 rounded-[9px]"
            >
              {resendVerificationMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Mail className="mr-2 h-4 w-4" />
              )}
              Resend Verification Email
            </Button>
          )}
          <Link href="/login" className="block">
            <Button className="w-full h-10 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover">
              Back to Sign in
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-warning/15 text-warning">
          <XCircle className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-foreground">
            Missing verification token
          </p>
          <p className="text-sm text-muted-foreground">
            Please open the exact verification link sent to your email address.
          </p>
        </div>
        <Link href="/login" className="block">
          <Button className="w-full h-10 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover">
            Back to Sign in
          </Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4 py-4 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">
          Verifying your email address...
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <XCircle className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-foreground">
            Verification failed
          </p>
          <p className="text-sm text-muted-foreground">
            {getApiErrorMessage(
              error,
              "This verification link is invalid or has expired."
            )}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/login">
            <Button className="w-full h-10 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover">
              Go to Sign in
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <div className="space-y-1.5">
        <p className="text-base font-semibold text-foreground">
          Email verified!
        </p>
        <p className="text-sm text-muted-foreground">
          Your account is verified. Redirecting you to PalmPulse Chat...
        </p>
      </div>
      <Link href="/chat/general" className="block">
        <Button className="w-full h-10 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover">
          Open PalmPulse Chat
        </Button>
      </Link>
    </div>
  );
}
