"use client";

import {
  Calendar,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Save,
  Shield,
  Trash2,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/features/auth/auth_store";
import { useAuth } from "@/features/auth/use_auth";
import { formatShortDate, getInitials } from "@/lib/format_utils";
import { profileFormSchema } from "../user_schema";
import { useUserMutations } from "../use_users";

export function ProfileView() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const { resendVerificationMutation } = useAuth();
  const { updateUserMutation, deleteUserMutation } = useUserMutations();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [nameValue, setNameValue] = useState(user?.name ?? "");
  const [nameError, setNameError] = useState<string | null>(null);

  // Sync only when the underlying stored user name actually changes
  useEffect(() => {
    if (user?.name !== undefined) {
      setNameValue(user.name);
      setNameError(null);
    }
  }, [user?.name]);

  if (!user) {
    return null;
  }

  const isAdmin = user.role === "admin";
  const isSaving = updateUserMutation.isPending;
  const trimmedName = nameValue.trim();
  const hasNameChanged = trimmedName !== user.name;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNameError(null);

    const parsed = profileFormSchema.safeParse({ name: nameValue });
    if (!parsed.success) {
      setNameError(
        parsed.error.flatten().fieldErrors.name?.[0] ?? "Please enter a valid name"
      );
      return;
    }

    if (parsed.data.name === user.name) {
      toast.info("No changes to save.");
      return;
    }

    try {
      const updated = await updateUserMutation.mutateAsync({
        userId: user.id,
        payload: { name: parsed.data.name },
      });
      setNameValue(updated.name);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteUserMutation.mutateAsync(user.id);
      clearAuth();
      router.replace("/login");
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Clean Profile Hero Card (no overlapping text!) */}
      <section className="rounded-2xl border border-border bg-card shadow-[0_2px_12px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="h-1.5 w-full bg-primary" />
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 shrink-0 ring-2 ring-primary/20">
              <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-bold tracking-tight text-foreground">
                  {user.name}
                </h2>
                <Badge
                  variant="secondary"
                  className={`rounded-full capitalize text-xs font-medium ${
                    isAdmin
                      ? "bg-primary-light text-primary"
                      : "bg-surface-secondary text-text-secondary"
                  }`}
                >
                  <Shield className="mr-1 h-3 w-3" />
                  {user.role}
                </Badge>
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user.isEmailVerified ? (
              <Badge
                variant="secondary"
                className="rounded-full bg-success/12 text-success px-3 py-1 text-xs font-medium"
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Verified Account
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={resendVerificationMutation.isPending}
                onClick={() => resendVerificationMutation.mutate(user.email)}
                className="h-9 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover shrink-0"
              >
                {resendVerificationMutation.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Mail className="mr-1.5 h-3.5 w-3.5" />
                )}
                Verify Email
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Main Two-Column Settings Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Edit Profile Form */}
        <section className="lg:col-span-2 rounded-2xl border border-border bg-card p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Personal Information
              </h3>
              <p className="text-xs text-muted-foreground">
                Update how your display name appears across channels and chats.
              </p>
            </div>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                value={nameValue}
                onChange={(event) => {
                  setNameValue(event.target.value);
                  if (nameError) setNameError(null);
                }}
                aria-invalid={Boolean(nameError)}
                className="h-10 rounded-[9px] bg-surface-secondary"
              />
              {nameError && (
                <p className="text-xs font-medium text-destructive">
                  {nameError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="profile-email">Email address</Label>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-muted">
                  <Lock className="h-3 w-3" />
                  Read-only
                </span>
              </div>
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                disabled
                readOnly
                className="h-10 rounded-[9px] bg-surface-secondary opacity-75 cursor-not-allowed"
              />
              <p className="text-[11px] text-text-muted">
                Email addresses are permanently locked after registration and
                cannot be modified.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-text-muted">
                {hasNameChanged
                  ? "You have unsaved changes."
                  : "Change your full name above to enable saving."}
              </p>
              <div className="flex items-center gap-2">
                {hasNameChanged && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setNameValue(user.name);
                      setNameError(null);
                    }}
                    className="h-10 rounded-[9px]"
                  >
                    Reset
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover font-medium px-5 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </section>

        {/* Right: Account Overview + Danger Zone */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] space-y-4">
            <h3 className="text-base font-semibold text-foreground">
              Account Overview
            </h3>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-secondary px-3.5 py-2.5">
                <dt className="flex items-center gap-1.5 text-text-secondary">
                  <Mail className="h-3.5 w-3.5" />
                  Verification
                </dt>
                <dd>
                  {user.isEmailVerified ? (
                    <Badge
                      variant="secondary"
                      className="rounded-full bg-success/12 text-success text-xs"
                    >
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="rounded-full bg-warning/15 text-warning text-xs"
                    >
                      <XCircle className="mr-1 h-3 w-3" />
                      Pending
                    </Badge>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-secondary px-3.5 py-2.5">
                <dt className="flex items-center gap-1.5 text-text-secondary">
                  <Shield className="h-3.5 w-3.5" />
                  Role
                </dt>
                <dd className="font-medium capitalize text-foreground">
                  {user.role}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-secondary px-3.5 py-2.5">
                <dt className="flex items-center gap-1.5 text-text-secondary">
                  <Calendar className="h-3.5 w-3.5" />
                  Member since
                </dt>
                <dd className="font-medium text-foreground tabular-nums">
                  {formatShortDate(user.createdAt)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-destructive/25 bg-card p-6 space-y-3">
            <h3 className="text-base font-semibold text-destructive">
              Danger Zone
            </h3>
            {isAdmin ? (
              <div className="rounded-xl bg-surface-secondary p-3.5 text-xs leading-relaxed text-text-secondary">
                Administrator accounts are protected from self-deletion to
                prevent locking out workspace management.
              </div>
            ) : (
              <>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Permanently remove your PalmPulse account and sign out of all
                  sessions. This cannot be undone.
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="w-full h-9 rounded-[9px]"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete My Account
                </Button>
              </>
            )}
          </section>
        </div>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove your account ({user.email}) from
              PalmPulse. You will be signed out immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-[9px]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteUserMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleDeleteAccount();
              }}
              className="rounded-[9px] bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteUserMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
