"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { MessageList } from "@/components/chat/MessageList";
import { MessageInput } from "@/components/chat/MessageInput";
import { TypingIndicator } from "@/components/chat/TypingIndicator";

type ChatAreaProps = {
  conversationId: Id<"conversations">;
  onBack?: () => void;
};

export function ChatArea({ conversationId, onBack }: ChatAreaProps) {
  const markAsRead = useMutation(api.conversationParticipants.markAsRead);

  useEffect(() => {
    markAsRead({ conversationId });
  }, [conversationId, markAsRead]);

  return (
    <div className="flex h-full flex-col">
      <MessageList conversationId={conversationId} />
      <TypingIndicator conversationId={conversationId} />
      <MessageInput conversationId={conversationId} />
    </div>
  );
}
