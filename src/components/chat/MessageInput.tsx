"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, RotateCcw } from "lucide-react";

type MessageInputProps = {
  conversationId: Id<"conversations">;
};

export function MessageInput({ conversationId }: MessageInputProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const sendMessage = useMutation(api.messages.send);
  const setTyping = useMutation(api.typing.setTyping);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [conversationId]);

  const clearTyping = useCallback(() => {
    setTyping({ conversationId, isTyping: false });
  }, [conversationId, setTyping]);

  const scheduleClearTyping = useCallback(() => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(clearTyping, 2000);
  }, [clearTyping]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setContent(e.target.value);
    setError(null);
    setTyping({ conversationId, isTyping: true });
    scheduleClearTyping();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text) return;

    setContent("");
    setError(null);
    clearTyping();
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    try {
      await sendMessage({ conversationId, content: text });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
      setContent(text);
    }
  };

  const handleRetry = async () => {
    const text = content.trim();
    if (!text) return;

    setContent("");
    setError(null);

    try {
      await sendMessage({ conversationId, content: text });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
      setContent(text);
    }
  };

  return (
    <div className="shrink-0 border-t border-border/80 bg-background px-4 py-4">
      {error && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive animate-in slide-in-from-bottom-2 duration-200">
          <span>Message couldn&apos;t be sent. Check your connection and try again.</span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="shrink-0 border-destructive/30 hover:bg-destructive/10"
          >
            <RotateCcw className="mr-1 size-3.5" />
            Retry
          </Button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex gap-3">
        <Input
          ref={inputRef}
          value={content}
          onChange={handleChange}
          placeholder="Type a message..."
          className="min-h-11 flex-1 rounded-full border-border/80 bg-muted/50 px-5 text-base placeholder:text-muted-foreground focus-visible:ring-2"
          autoComplete="off"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!content.trim()}
          className="h-11 w-11 shrink-0 rounded-full"
        >
          <Send className="size-4" aria-label="Send" />
        </Button>
      </form>
    </div>
  );
}
