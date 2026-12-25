"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthUser } from "@/features/auth/auth_types";
import {
  createUserFormSchema,
  type CreateUserFormValues,
  editUserFormSchema,
  type EditUserFormValues,
} from "../user_schema";
import { useUserMutations } from "../use_users";

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateUserDialog({
  open,
  onOpenChange,
}: CreateUserDialogProps) {
  const { createUserMutation } = useUserMutations();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      isEmailVerified: true,
    },
  });

  const isPending = isSubmitting || createUserMutation.isPending;

  const onSubmit = async (values: CreateUserFormValues) => {
    try {
      await createUserMutation.mutateAsync({ ...values, role: "user" });
      reset();
      onOpenChange(false);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Create Member</DialogTitle>
          <DialogDescription>
            Add a new member account to PalmPulse. Admins can only create member
            accounts.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="create-user-name">Full name</Label>
            <Input
              id="create-user-name"
              placeholder="Aarav Shrestha"
              className="h-10 rounded-[9px] bg-surface-secondary"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-user-email">Email</Label>
            <Input
              id="create-user-email"
              type="email"
              placeholder="aarav@company.com"
              className="h-10 rounded-[9px] bg-surface-secondary"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-user-password">Password</Label>
            <Input
              id="create-user-password"
              type="password"
              placeholder="Strong password (incl. special char)"
              className="h-10 rounded-[9px] bg-surface-secondary"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="rounded-[9px] border border-border bg-surface-secondary/70 px-3 py-2 text-xs text-text-secondary">
            Account role will be assigned as{" "}
            <span className="font-semibold text-foreground">Member (user)</span>.
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-primary"
              {...register("isEmailVerified")}
            />
            Mark email as verified
          </label>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[9px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create User
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface EditUserDialogProps {
  user: AuthUser | null;
  onOpenChange: (open: boolean) => void;
}

export function EditUserDialog({ user, onOpenChange }: EditUserDialogProps) {
  const { updateUserMutation } = useUserMutations();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: {
      name: user?.name ?? "",
      role: user?.role ?? "user",
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        role: user.role,
      });
    }
  }, [reset, user]);

  const isPending = isSubmitting || updateUserMutation.isPending;

  const onSubmit = async (values: EditUserFormValues) => {
    if (!user) return;
    try {
      await updateUserMutation.mutateAsync({
        userId: user.id,
        payload: values,
      });
      onOpenChange(false);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>
            Update display name and role permissions. Email cannot be changed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-user-name">Full name</Label>
            <Input
              id="edit-user-name"
              className="h-10 rounded-[9px] bg-surface-secondary"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-user-email">Email (immutable)</Label>
            <Input
              id="edit-user-email"
              type="email"
              value={user?.email ?? ""}
              disabled
              readOnly
              className="h-10 rounded-[9px] bg-surface-secondary opacity-70 cursor-not-allowed"
            />
            <p className="text-[11px] text-text-muted">
              Email addresses cannot be changed after account creation.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-user-role">Role</Label>
            <select
              id="edit-user-role"
              className="flex h-10 w-full rounded-[9px] border border-input bg-surface-secondary px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              {...register("role")}
            >
              <option value="user">Member (user)</option>
              <option value="admin">Administrator (admin)</option>
            </select>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[9px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
