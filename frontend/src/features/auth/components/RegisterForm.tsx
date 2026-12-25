"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Eye, EyeOff, Loader2, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerFormSchema, type RegisterFormValues } from "../auth_schema";
import { useAuth } from "../use_auth";

const PASSWORD_RULES = [
  { label: "8+ characters", test: (v: string) => v.length >= 8 },
  { label: "Uppercase", test: (v: string) => /[A-Z]/.test(v) },
  { label: "Lowercase", test: (v: string) => /[a-z]/.test(v) },
  { label: "Number", test: (v: string) => /[0-9]/.test(v) },
  { label: "Special char", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const;

export function RegisterForm() {
  const { registerMutation } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const watchedPassword = useWatch({ control, name: "password" }) ?? "";
  const isPending = isSubmitting || registerMutation.isPending;

  const onSubmit = async (values: RegisterFormValues) => {
    await registerMutation
      .mutateAsync({
        name: values.name,
        email: values.email,
        password: values.password,
      })
      .catch(() => undefined);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="register-name">Full name</Label>
        <Input
          id="register-name"
          type="text"
          autoComplete="name"
          placeholder="Enter your name"
          aria-invalid={Boolean(errors.name)}
          className="h-10 rounded-lg bg-secondary/60 border-input"
          {...register("name")}
        />
        {errors.name && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-email">Email address</Label>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          placeholder="email@gmail.com"
          aria-invalid={Boolean(errors.email)}
          className="h-10 rounded-lg bg-secondary/60 border-input"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-password">Password</Label>
        <div className="relative">
          <Input
            id="register-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Create a strong password"
            aria-invalid={Boolean(errors.password)}
            className="h-10 rounded-lg bg-secondary/60 border-input pr-10"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        <ul className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1">
          {PASSWORD_RULES.map((rule) => {
            const passed = rule.test(watchedPassword);
            return (
              <li
                key={rule.label}
                className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                  passed ? "text-success" : "text-muted-foreground"
                }`}
              >
                {passed ? (
                  <Check className="h-3 w-3 shrink-0" />
                ) : (
                  <X className="h-3 w-3 shrink-0 opacity-60" />
                )}
                <span>{rule.label}</span>
              </li>
            );
          })}
        </ul>

        {errors.password && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-confirm-password">Confirm password</Label>
        <Input
          id="register-confirm-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          aria-invalid={Boolean(errors.confirmPassword)}
          className="h-10 rounded-lg bg-secondary/60 border-input"
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="w-full h-10 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-medium mt-2"
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creating account...
          </>
        ) : (
          <>
            <UserPlus className="mr-2 h-4 w-4" />
            Create account
          </>
        )}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
