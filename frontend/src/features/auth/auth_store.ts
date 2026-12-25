import { create } from "zustand";
import type { AuthUser } from "./auth_types";

interface AuthState {
  user: AuthUser | null;
  isInitialized: boolean;
  setUser: (user: AuthUser | null) => void;
  setInitialized: (initialized: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isInitialized: false,
  setUser: (user) => set({ user, isInitialized: true }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  clearAuth: () => set({ user: null, isInitialized: true }),
}));
