import { create } from "zustand";
import type { OnlineUser, TypingUser } from "./chat_types";

interface ChatState {
  onlineUsers: OnlineUser[];
  onlineCount: number;
  typingByRoom: Record<string, TypingUser[]>;
  isSocketConnected: boolean;
  setPresence: (onlineCount: number, users: OnlineUser[]) => void;
  setTypingForRoom: (slug: string, users: TypingUser[]) => void;
  setSocketConnected: (connected: boolean) => void;
  resetChatState: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  onlineUsers: [],
  onlineCount: 0,
  typingByRoom: {},
  isSocketConnected: false,
  setPresence: (onlineCount, onlineUsers) => set({ onlineCount, onlineUsers }),
  setTypingForRoom: (slug, users) =>
    set((state) => ({
      typingByRoom: {
        ...state.typingByRoom,
        [slug]: users,
      },
    })),
  setSocketConnected: (isSocketConnected) => set({ isSocketConnected }),
  resetChatState: () =>
    set({
      onlineUsers: [],
      onlineCount: 0,
      typingByRoom: {},
      isSocketConnected: false,
    }),
}));
