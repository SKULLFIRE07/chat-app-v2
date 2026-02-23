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

export default function ChatPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<
    Id<"conversations"> | null
  >(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile: overlay sidebar */}
      <div
        className={`fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden ${sidebarOpen ? "block" : "hidden"}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r bg-background transition-transform md:relative md:z-auto md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Sidebar
          selectedConversationId={selectedConversationId}
          onSelectConversation={setSelectedConversationId}
          onCloseSidebar={() => setSidebarOpen(false)}
        />
      </aside>

      <main className="flex flex-1 flex-col min-w-0">
        {/* Header: back (mobile) | menu toggle | chat title | user */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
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

  if (!conversation) return null;

  return (
    <div className="flex flex-col gap-0 truncate">
      <span className="truncate font-medium">{conversation.name}</span>
      {conversation.isGroup && (
        <span className="truncate text-xs text-muted-foreground">
          {conversation.memberCount} members
        </span>
      )}
    </div>
  );
}

function EmptyChatState({ onStartChat }: { onStartChat: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-muted-foreground">
        No conversation selected
      </p>
      <p className="text-sm text-muted-foreground">
        Choose a user from the sidebar or start a new conversation
      </p>
      <Button variant="outline" onClick={onStartChat} className="md:hidden">
        Open conversations
      </Button>
    </div>
  );
}
