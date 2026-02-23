"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { UserButton } from "@clerk/nextjs";
import { Sidebar } from "@/components/chat/Sidebar";
import { ChatArea } from "@/components/chat/ChatArea";
import { Button } from "@/components/ui/button";
import { Menu, ArrowLeft } from "lucide-react";
import { formatRelativeTime } from "@/lib/formatTimestamp";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<
    Id<"conversations"> | null
  >(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {/* Mobile: overlay sidebar */}
      <div
        className={`fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden ${sidebarOpen ? "block" : "hidden"}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-border/80 bg-background shadow-sm transition-transform md:relative md:z-auto md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Sidebar
          selectedConversationId={selectedConversationId}
          onSelectConversation={setSelectedConversationId}
          onCloseSidebar={() => setSidebarOpen(false)}
        />
      </aside>

      <main className="flex flex-1 flex-col min-w-0">
        {/* Header: back (mobile) | menu toggle | chat title | user */}
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border/80 bg-background px-4 shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="size-5" />
          </Button>

          {selectedConversationId ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setSelectedConversationId(null)}
                aria-label="Back to list"
              >
                <ArrowLeft className="size-5" />
              </Button>
              <div className="flex-1 min-w-0">
                <ChatHeader conversationId={selectedConversationId} />
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center">
              <span className="text-muted-foreground">Select a conversation</span>
            </div>
          )}

          <UserButton afterSignOutUrl="/" />
        </header>

        <div className="flex-1 overflow-hidden">
          {selectedConversationId ? (
            <ChatArea
              conversationId={selectedConversationId}
              onBack={() => setSelectedConversationId(null)}
            />
          ) : (
            <EmptyChatState onStartChat={() => setSidebarOpen(true)} />
          )}
        </div>
      </main>
    </div>
  );
}

function ChatHeader({
  conversationId,
}: {
  conversationId: Id<"conversations">;
}) {
  const conversation = useQuery(api.conversations.getConversation, {
    conversationId,
  });
  const typingUsers = useQuery(api.typing.getTypingUsers, { conversationId });
  const currentUser = useQuery(api.users.getCurrentUser);
  const presenceMap = useQuery(api.presence.getPresenceMap) ?? {};

  if (!conversation) return null;

  const othersTyping = (typingUsers ?? []).filter(
    (u: { _id: Id<"users"> }) => u._id !== currentUser?._id
  );
  const otherUserId = conversation.otherUser?._id as string | undefined;
  const presence = otherUserId ? presenceMap[otherUserId] : undefined;
  const statusText = othersTyping.length > 0
    ? `${othersTyping.map((u: { name: string }) => u.name).join(", ")} ${othersTyping.length === 1 ? "is" : "are"} typing...`
    : conversation.isGroup
      ? `${conversation.memberCount} members`
      : presence?.online
        ? "Online"
        : presence?.lastSeenAt
          ? `Last seen ${formatRelativeTime(presence.lastSeenAt)}`
          : `${conversation.memberCount} members`;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 truncate">
      <span className="truncate text-base font-semibold">{conversation.name}</span>
      <span
        className={cn(
          "truncate text-xs",
          othersTyping.length > 0 ? "text-primary" : "text-muted-foreground"
        )}
      >
        {statusText}
      </span>
    </div>
  );
}

function EmptyChatState({ onStartChat }: { onStartChat: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-12 text-center">
      <div className="rounded-full bg-muted p-8">
        <svg className="size-16 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
        </svg>
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Select a conversation</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Choose a contact from the sidebar or start a new conversation
        </p>
      </div>
      <Button variant="outline" size="lg" onClick={onStartChat} className="md:hidden rounded-full">
        Open conversations
      </Button>
    </div>
  );
}
