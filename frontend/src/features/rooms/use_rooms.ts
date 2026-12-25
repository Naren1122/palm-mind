"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { STATS_QUERY_KEY } from "@/features/stats/use_overview_stats";
import { getApiErrorMessage } from "@/lib/api_client";
import { roomApi } from "./room_api";
import type { CreateRoomPayload } from "./room_types";

export const ROOMS_QUERY_KEY = ["rooms"] as const;

export function roomMembersQueryKey(slug: string) {
  return ["room-members", slug] as const;
}

export function useRooms() {
  return useQuery({
    queryKey: ROOMS_QUERY_KEY,
    queryFn: () => roomApi.list(),
    staleTime: 15 * 1000,
  });
}

export function useRoomMembers(slug: string, enabled = true) {
  return useQuery({
    queryKey: roomMembersQueryKey(slug),
    queryFn: () => roomApi.getMembers(slug),
    enabled: Boolean(slug) && enabled,
  });
}

export function useRoomMutations() {
  const queryClient = useQueryClient();

  const createRoomMutation = useMutation({
    mutationFn: (payload: CreateRoomPayload) => roomApi.create(payload),
    onSuccess: (room) => {
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: STATS_QUERY_KEY });
      toast.success(`Room #${room.slug} created`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not create room"));
    },
  });

  const createDirectRoomMutation = useMutation({
    mutationFn: (targetUserId: string) => roomApi.createDirect(targetUserId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not open direct message"));
    },
  });

  const requestJoinMutation = useMutation({
    mutationFn: (slug: string) => roomApi.requestJoin(slug),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      toast.success("Join request sent! Waiting for admin approval.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not send join request"));
    },
  });

  const leaveRoomMutation = useMutation({
    mutationFn: (slug: string) => roomApi.leave(slug),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      toast.success("You left the room");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not leave room"));
    },
  });

  const approveRequestMutation = useMutation({
    mutationFn: ({ slug, userId }: { slug: string; userId: string }) =>
      roomApi.approveRequest(slug, userId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: roomMembersQueryKey(variables.slug),
      });
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      toast.success("Join request approved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not approve request"));
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: ({ slug, userId }: { slug: string; userId: string }) =>
      roomApi.rejectRequest(slug, userId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: roomMembersQueryKey(variables.slug),
      });
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      toast.success("Join request rejected");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not reject request"));
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({ slug, userId }: { slug: string; userId: string }) =>
      roomApi.removeMember(slug, userId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: roomMembersQueryKey(variables.slug),
      });
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      toast.success("Member removed from room");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not remove member"));
    },
  });

  const deleteRoomMutation = useMutation({
    mutationFn: (slug: string) => roomApi.delete(slug),
    onSuccess: (_data, slug) => {
      void queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: STATS_QUERY_KEY });
      toast.success(`Room #${slug} deleted`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not delete room"));
    },
  });

  return {
    createRoomMutation,
    createDirectRoomMutation,
    requestJoinMutation,
    leaveRoomMutation,
    approveRequestMutation,
    rejectRequestMutation,
    removeMemberMutation,
    deleteRoomMutation,
  };
}
