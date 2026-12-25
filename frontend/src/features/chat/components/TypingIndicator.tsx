"use client";

import type { TypingUser } from "../chat_types";

interface TypingIndicatorProps {
  users: TypingUser[];
}

export function TypingIndicator({ users }: TypingIndicatorProps) {
  if (users.length === 0) {
    return <div className="h-5" aria-hidden="true" />;
  }

  const label =
    users.length === 1
      ? `${users[0].name} is typing`
      : users.length === 2
        ? `${users[0].name} and ${users[1].name} are typing`
        : `${users[0].name} and ${users.length - 1} others are typing`;

  return (
    <div
      className="flex h-5 items-center gap-2 text-xs text-text-secondary"
      aria-live="polite"
    >
      <span className="inline-flex items-center gap-1">
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-primary" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-primary" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-primary" />
      </span>
      <span>{label}...</span>
    </div>
  );
}
