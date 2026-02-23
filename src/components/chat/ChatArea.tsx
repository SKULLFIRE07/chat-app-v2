"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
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
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b bg-muted/30 px-3 py-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder='Search in conversation ("project")'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        {searchQuery.trim() && (
          <p className="mt-1.5 text-xs text-muted-foreground">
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
      />
      <TypingIndicator conversationId={conversationId} />
      <MessageInput conversationId={conversationId} />
    </div>
  );
}
