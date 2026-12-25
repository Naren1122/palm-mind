import type { Metadata } from "next";
import { AuthSplitLayout } from "@/features/auth/components/AuthSplitLayout";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create account — PalmPulse",
};

export default function RegisterPage() {
  return (
    <AuthSplitLayout
      title="Create your account"
      description="Join PalmPulse to collaborate in real-time chat rooms."
    >
      <RegisterForm />
    </AuthSplitLayout>
  );
}
