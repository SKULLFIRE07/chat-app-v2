"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { UserButton } from "@clerk/nextjs";
import { Sidebar } from "@/components/chat/Sidebar";
import { ChatArea } from "@/components/chat/ChatArea";
import { GroupInfo } from "@/components/chat/GroupInfo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Menu, ArrowLeft, MessageCirclePlus } from "lucide-react";
import { formatRelativeTime } from "@/lib/formatTimestamp";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<
    Id<"conversations"> | null
  >(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSidebar();
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        openSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openSidebar, closeSidebar]);

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {/* Mobile: overlay sidebar */}
      <div
        className={`fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden ${sidebarOpen ? "block" : "hidden"}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 border-r border-border/80 bg-background shadow-xl transition-transform duration-300 ease-out md:relative md:z-auto md:shadow-lg",
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <Sidebar
          selectedConversationId={selectedConversationId}
          onSelectConversation={setSelectedConversationId}
          onCloseSidebar={() => setSidebarOpen(false)}
        />
      </aside>

      <main className="flex flex-1 flex-col min-w-0">
        {/* Header: back (mobile) | menu toggle | chat title | user */}
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border/80 bg-background/95 px-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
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
              <div className="flex flex-1 items-center gap-1 min-w-0">
                <ChatHeader
                  conversationId={selectedConversationId}
                  onLeaveGroup={() => setSelectedConversationId(null)}
                />
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col gap-0.5">
              <span className="text-muted-foreground">Select a conversation</span>
              <span className="text-[10px] text-muted-foreground/70 hidden sm:inline">
                Ctrl+K to search · Esc to close
              </span>
            </div>
          )}

          <ThemeToggle className="shrink-0" />
          <UserButton afterSignOutUrl="/" />
        </header>

        <div className="relative flex-1 overflow-hidden">
          {selectedConversationId ? (
            <div className="h-full animate-in fade-in-0 duration-300">
              <ChatArea
                conversationId={selectedConversationId}
                onBack={() => setSelectedConversationId(null)}
              />
            </div>
          ) : (
            <EmptyChatState onStartChat={openSidebar} />
          )}
          {/* FAB: open sidebar / new chat on mobile */}
          {selectedConversationId && !sidebarOpen && (
            <Button
              size="icon"
              className="fixed bottom-24 right-6 z-30 size-14 rounded-full shadow-xl md:hidden animate-in fade-in-0 zoom-in-95 duration-200"
              onClick={openSidebar}
              aria-label="Open conversations"
            >
              <MessageCirclePlus className="size-6" />
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

function ChatHeader({
  conversationId,
  onLeaveGroup,
}: {
  conversationId: Id<"conversations">;
  onLeaveGroup?: () => void;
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
    <>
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
      {conversation.isGroup && (
        <GroupInfo
          conversationId={conversationId}
          conversationName={conversation.name ?? "Group"}
          onLeaveSuccess={onLeaveGroup}
        />
      )}
    </>
  );
}

function EmptyChatState({ onStartChat }: { onStartChat: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-10 p-12 text-center">
      <div className="rounded-2xl bg-gradient-to-br from-primary/10 via-muted/50 to-primary/5 p-12 shadow-lg ring-1 ring-border/50 transition-transform hover:scale-[1.02]">
        <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-2xl bg-primary/10">
          <svg className="size-10 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome to Chat</h2>
        <p className="mt-2 max-w-sm text-muted-foreground">
          Choose a contact from the sidebar or start a new group chat to begin
        </p>
      </div>
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <p>Try searching for a user or browse recent conversations</p>
        <Button variant="outline" size="lg" onClick={onStartChat} className="rounded-full shadow-md md:hidden">
          Open conversations
        </Button>
      </div>
    </div>
  );
}
