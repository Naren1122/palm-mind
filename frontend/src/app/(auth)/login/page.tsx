import type { Metadata } from "next";
import { AuthSplitLayout } from "@/features/auth/components/AuthSplitLayout";
import { LoginForm } from "@/features/auth/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign in — PalmPulse",
};

export default function LoginPage() {
  return (
    <AuthSplitLayout
      title="Welcome back"
      description="Sign in to join your team rooms and monitor live activity."
    >
      <LoginForm />
    </AuthSplitLayout>
  );
}
