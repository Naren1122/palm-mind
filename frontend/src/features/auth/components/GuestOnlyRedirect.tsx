"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { authApi } from "../auth_api";
import { useAuthStore } from "../auth_store";

export function GuestOnlyRedirect() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  useEffect(() => {
    if (user) {
      router.replace("/chat/general");
      return;
    }

    let active = true;

    async function checkExistingSession() {
      try {
        const currentUser = await authApi.getMe();
        if (active) {
          setUser(currentUser);
          router.replace("/chat/general");
        }
      } catch {
        if (active) {
          clearAuth();
        }
      }
    }

    void checkExistingSession();

    return () => {
      active = false;
    };
  }, [clearAuth, router, setUser, user]);

  return null;
}
