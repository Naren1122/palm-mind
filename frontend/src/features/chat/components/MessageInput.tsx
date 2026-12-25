"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Send } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { messageFormSchema, type MessageFormValues } from "../chat_schema";

interface MessageInputProps {
  roomName: string;
  disabled?: boolean;
  onSendMessage: (content: string) => Promise<void> | void;
  onTypingStart: () => void;
  onTypingStop: () => void;
}

export function MessageInput({
  roomName,
  disabled = false,
  onSendMessage,
  onTypingStart,
  onTypingStop,
}: MessageInputProps) {
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MessageFormValues>({
    resolver: zodResolver(messageFormSchema),
    defaultValues: { content: "" },
  });

  const watchedContent = useWatch({ control, name: "content" }) ?? "";

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
      if (isTypingRef.current) {
        onTypingStop();
      }
    };
  }, [onTypingStop]);

  const emitDebouncedTyping = () => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTypingStart();
    }

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onTypingStop();
    }, 1500);
  };

  const stopTypingImmediately = () => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingStop();
    }
  };

  const onSubmit = async (values: MessageFormValues) => {
    stopTypingImmediately();
    reset({ content: "" });
    await onSendMessage(values.content);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (watchedContent.trim().length > 0 && !disabled && !isSubmitting) {
        void handleSubmit(onSubmit)();
      }
    }
  };

  const { onChange, ...contentRegister } = register("content");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-1.5">
      <div className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all">
        <Textarea
          rows={1}
          disabled={disabled}
          placeholder={`Write a message in ${roomName}...`}
          aria-label={`Write a message in ${roomName}`}
          onKeyDown={handleKeyDown}
          onChange={(event) => {
            void onChange(event);
            if (event.target.value.trim().length > 0) {
              emitDebouncedTyping();
            } else {
              stopTypingImmediately();
            }
          }}
          className="min-h-[42px] max-h-32 resize-none border-0 bg-transparent px-2.5 py-2.5 text-sm shadow-none focus-visible:ring-0"
          {...contentRegister}
        />

        <Button
          type="submit"
          size="icon"
          disabled={disabled || isSubmitting || watchedContent.trim().length === 0}
          aria-label="Send message"
          className="h-10 w-10 shrink-0 rounded-[10px] bg-primary text-primary-foreground hover:bg-primary-hover"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>

      <div className="flex items-center justify-between px-1">
        {errors.content ? (
          <p className="text-xs font-medium text-destructive">
            {errors.content.message}
          </p>
        ) : (
          <p className="text-[11px] text-text-muted">
            Press <kbd className="rounded bg-surface-secondary px-1 py-0.5 font-mono text-[10px]">Enter</kbd> to send &middot;{" "}
            <kbd className="rounded bg-surface-secondary px-1 py-0.5 font-mono text-[10px]">Shift + Enter</kbd> for new line
          </p>
        )}
        <span className="text-[11px] text-text-muted tabular-nums">
          {watchedContent.length}/2000
        </span>
      </div>
    </form>
  );
}
