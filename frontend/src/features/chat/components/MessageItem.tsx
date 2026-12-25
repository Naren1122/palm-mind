"use client";

import { Clock, Trash2 } from "lucide-react";
import { memo, useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatMessageTime, getInitials } from "@/lib/format_utils";
import type { MessageDTO } from "../chat_types";

interface MessageItemProps {
  message: MessageDTO;
  isOwnMessage: boolean;
  canDelete: boolean;
  onDelete: (messageId: string) => void;
}

function MessageItemComponent({
  message,
  isOwnMessage,
  canDelete,
  onDelete,
}: MessageItemProps) {
  // Format timestamps client-side to prevent SSR/CSR hydration mismatches
  const [timeLabel, setTimeLabel] = useState("");

  useEffect(() => {
    setTimeLabel(formatMessageTime(message.createdAt));
  }, [message.createdAt]);

  if (message.type === "system") {
    return (
      <div className="flex justify-center py-1 animate-message-in">
        <span className="rounded-full border border-border bg-surface-secondary px-3 py-1 text-xs text-text-secondary">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`group flex items-end gap-2.5 animate-message-in ${
        isOwnMessage ? "justify-end" : "justify-start"
      }`}
    >
      {!isOwnMessage && (
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback className="bg-primary-light text-primary text-[11px] font-semibold">
            {getInitials(message.senderName)}
          </AvatarFallback>
        </Avatar>
      )}

      <div
        className={`flex max-w-[78%] sm:max-w-[68%] flex-col gap-1 ${
          isOwnMessage ? "items-end" : "items-start"
        }`}
      >
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-medium text-text-secondary">
            {isOwnMessage ? "You" : message.senderName}
          </span>
          {timeLabel && (
            <span className="text-[11px] text-text-muted tabular-nums">
              {timeLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isOwnMessage && canDelete && !message.isOptimistic && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Delete message"
              onClick={() => onDelete(message.id)}
              className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}

          <div
            className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
              isOwnMessage
                ? "bg-primary text-primary-foreground rounded-br-sm shadow-xs"
                : "bg-surface-secondary text-foreground border border-border rounded-bl-sm"
            } ${message.isOptimistic ? "opacity-75" : ""}`}
          >
            {message.content}
          </div>

          {!isOwnMessage && canDelete && !message.isOptimistic && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Delete message"
              onClick={() => onDelete(message.id)}
              className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        {message.isOptimistic && (
          <span className="flex items-center gap-1 px-1 text-[11px] text-text-muted">
            <Clock className="h-3 w-3" />
            Sending...
          </span>
        )}
      </div>

      {isOwnMessage && (
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback className="bg-primary text-primary-foreground text-[11px] font-semibold">
            {getInitials(message.senderName)}
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}

export const MessageItem = memo(MessageItemComponent);
