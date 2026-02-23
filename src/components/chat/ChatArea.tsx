"use client";

import { useCallback, useEffect, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export type ReplyingTo = {
  messageId: Id<"messages">;
  content: string;
  senderName: string;
};
import { MessageList } from "@/components/chat/MessageList";
import { MessageInput } from "@/components/chat/MessageInput";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

type ChatAreaProps = {
  conversationId: Id<"conversations">;
  onBack?: () => void;
};

export function ChatArea({ conversationId }: ChatAreaProps) {
  const markAsRead = useMutation(api.conversationParticipants.markAsRead);
  const [searchQuery, setSearchQuery] = useState("");
  const [replyingTo, setReplyingTo] = useState<ReplyingTo | null>(null);

  const handleReply = useCallback((msg: { _id: Id<"messages">; content: string; senderName: string }) => {
    setReplyingTo({ messageId: msg._id, content: msg.content, senderName: msg.senderName });
  }, []);
  const handleCancelReply = useCallback(() => setReplyingTo(null), []);

  useEffect(() => setReplyingTo(null), [conversationId]);
  const searchResults = useQuery(
    api.messages.search,
    searchQuery.trim()
      ? { conversationId, query: searchQuery.trim(), limit: 20 }
      : "skip"
  );

  useEffect(() => {
    markAsRead({ conversationId });
  }, [conversationId, markAsRead]);

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="shrink-0 border-b border-border/80 bg-muted/20 px-4 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder='Search in conversation...'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 rounded-lg border-border/80 bg-background pl-9 focus-visible:ring-2"
          />
        </div>
        {searchQuery.trim() && (
          <p className="mt-2 text-xs text-muted-foreground">
            {searchResults === undefined
              ? "Searching..."
              : searchResults.length === 0
                ? "No messages found"
                : `Found ${searchResults.length} message${searchResults.length !== 1 ? "s" : ""}`}
          </p>
        )}
      </div>
      <MessageList
        conversationId={conversationId}
        searchQuery={searchQuery.trim() || undefined}
        searchResults={searchResults}
        onReply={handleReply}
      />
      <TypingIndicator conversationId={conversationId} />
      <MessageInput
        conversationId={conversationId}
        replyingTo={replyingTo}
        onCancelReply={handleCancelReply}
      />
    </div>
  );
}
