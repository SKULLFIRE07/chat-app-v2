"use client";

import { useState, useCallback, useRef } from "react";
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
    <div className="shrink-0 border-t p-3">
      {error && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="shrink-0"
          >
            <RotateCcw className="mr-1 size-3.5" />
            Retry
          </Button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={content}
          onChange={handleChange}
          placeholder="Type a message..."
          className="flex-1"
          autoComplete="off"
        />
        <Button type="submit" size="icon" disabled={!content.trim()}>
          <Send className="size-4" aria-label="Send" />
        </Button>
      </form>
    </div>
  );
}
