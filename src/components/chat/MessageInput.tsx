"use client";

import { useState, useCallback, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send } from "lucide-react";

const TYPING_DEBOUNCE_MS = 500;

type MessageInputProps = {
  conversationId: Id<"conversations">;
};

export function MessageInput({ conversationId }: MessageInputProps) {
  const [content, setContent] = useState("");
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
    setTyping({ conversationId, isTyping: true });
    scheduleClearTyping();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text) return;

    setContent("");
    clearTyping();
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    try {
      await sendMessage({ conversationId, content: text });
    } catch (err) {
      console.error(err);
      setContent(text);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex shrink-0 gap-2 border-t p-3"
    >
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
  );
}
