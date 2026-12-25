//used to fetch, cache, synchronize, and manage server data in frontend applications.
// main reasons instead of manual useeffect, useState, isloading -> less boilerplate,smart caching, cursor Pagination easy, live  Socket.IO Sync, CLean State Separation.

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api_client";
import { disconnectSocketClient } from "@/lib/socket_client";
import { authApi } from "./auth_api";
import { useAuthStore } from "./auth_store";
import type { LoginRequest, RegisterRequest } from "./auth_types";

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const setUser = useAuthStore((state) => state.setUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const loginMutation = useMutation({
    mutationFn: (payload: LoginRequest) => authApi.login(payload),
    onSuccess: (session) => {
      setUser(session.user);
      toast.success(`Welcome back, ${session.user.name}!`);
      router.replace("/chat/general");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Invalid email or password"));
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterRequest) => authApi.register(payload),
    onSuccess: (result) => {
      toast.success(
        "Account created! Please verify your email before signing in."
      );
      router.replace(
        `/verify-email?pending=1&email=${encodeURIComponent(result.user.email)}`
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not create account"));
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      disconnectSocketClient();
      clearAuth();
      queryClient.clear();
      router.replace("/login");
    },
    onSuccess: () => {
      toast.success("Logged out successfully");
    },
  });

  const resendVerificationMutation = useMutation({
    mutationFn: (email?: string) => authApi.resendVerification(email),
    onSuccess: () => {
      toast.success("Verification email sent! Check your inbox or server log.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not send verification email"));
    },
  });

  const refreshCurrentUser = useCallback(async () => {
    try {
      const currentUser = await authApi.getMe();
      setUser(currentUser);
      return currentUser;
    } catch {
      clearAuth();
      return null;
    }
  }, [clearAuth, setUser]);

  return {
    user,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === "admin",
    isInitialized,
    loginMutation,
    registerMutation,
    logoutMutation,
    resendVerificationMutation,
    refreshCurrentUser,
  };
}
