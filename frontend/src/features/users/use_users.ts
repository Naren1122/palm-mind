"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/auth_store";
import { STATS_QUERY_KEY } from "@/features/stats/use_overview_stats";
import { getApiErrorMessage } from "@/lib/api_client";
import { userApi } from "./user_api";
import type {
  CreateUserPayload,
  ListUsersParams,
  UpdateUserPayload,
} from "./user_types";

export const USERS_QUERY_KEY = ["users"] as const;

export function usersQueryKey(params: ListUsersParams) {
  return [...USERS_QUERY_KEY, params] as const;
}

export function useUsersList(params: ListUsersParams) {
  return useQuery({
    queryKey: usersQueryKey(params),
    queryFn: () => userApi.list(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useDirectoryUsers(search: string, enabled = true) {
  return useQuery({
    queryKey: [...USERS_QUERY_KEY, "directory", search] as const,
    queryFn: () => userApi.listDirectory(search || undefined),
    enabled,
    staleTime: 15 * 1000,
  });
}

export function useUserMutations() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const createUserMutation = useMutation({
    mutationFn: (payload: CreateUserPayload) => userApi.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: STATS_QUERY_KEY });
      toast.success("User created successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not create user"));
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserPayload;
    }) => userApi.update(userId, payload),
    onSuccess: (updatedUser) => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      if (currentUser && currentUser.id === updatedUser.id) {
        setUser(updatedUser);
      }
      toast.success("User updated successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not update user"));
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (userId: string) => userApi.delete(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: STATS_QUERY_KEY });
      toast.success("User deleted successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not delete user"));
    },
  });

  return { createUserMutation, updateUserMutation, deleteUserMutation };
}
