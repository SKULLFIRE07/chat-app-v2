"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime, formatShortTime } from "@/lib/formatTimestamp";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { CreateGroupModal } from "./CreateGroupModal";
import { Skeleton } from "@/components/ui/skeleton";

type SidebarProps = {
  selectedConversationId: Id<"conversations"> | null;
  onSelectConversation: (id: Id<"conversations">) => void;
  onCloseSidebar?: () => void;
};

export function Sidebar({
  selectedConversationId,
  onSelectConversation,
  onCloseSidebar,
}: SidebarProps) {
  const [search, setSearch] = useState("");
  const conversations = useQuery(api.conversations.getConversations);
  const users = useQuery(api.users.getAllExceptCurrent);
  const getOrCreateConversation = useMutation(
    api.conversations.getOrCreateConversation
  );
  const onlineUserIds = useQuery(api.presence.getOnlineUserIds) ?? [];
  const presenceMap = useQuery(api.presence.getPresenceMap) ?? {};

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u: { name: string }) => u.name.toLowerCase().includes(q));
  }, [users, search]);

  const filteredConversations = useMemo(() => {
    if (!conversations) return [];
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c: { name: string }) =>
      c.name.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  const handleSelectUser = async (userId: Id<"users">) => {
    try {
      const conversationId = await getOrCreateConversation({ otherUserId: userId });
      onSelectConversation(conversationId);
      onCloseSidebar?.();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectConversation = (conversationId: Id<"conversations">) => {
    onSelectConversation(conversationId);
    onCloseSidebar?.();
  };

  const handleGroupCreated = (conversationId: Id<"conversations">) => {
    onSelectConversation(conversationId);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border/80 bg-background/95 p-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <h2 className="mb-4 text-xl font-bold tracking-tight">Chat</h2>
        <CreateGroupModal
          users={users ?? []}
          onCreated={handleGroupCreated}
          onCloseSidebar={onCloseSidebar}
        />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search users and conversations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-lg border-border/80 bg-muted/50 pl-9 placeholder:text-muted-foreground focus-visible:ring-2"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <div className="space-y-0.5 p-3">
          {conversations === undefined && (
            <div className="space-y-1 p-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4 rounded-xl px-4 py-3">
                  <Skeleton className="size-11 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {filteredConversations.length > 0 && (
            <>
              <p className="mb-2 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recent
              </p>
              {filteredConversations.map((c) => (
                <ConversationItem
                  key={c.conversationId}
                  name={c.name}
                  isGroup={c.isGroup}
                  memberCount={c.memberCount ?? 0}
                  otherUser={c.otherUser}
                  lastMessage={c.lastMessage}
                  unreadCount={c.unreadCount}
                  isSelected={selectedConversationId === c.conversationId}
                  onClick={() => handleSelectConversation(c.conversationId)}
                  isOnline={!c.isGroup && onlineUserIds.includes(c.otherUser._id as Id<"users">)}
                  lastSeenAt={
                    !c.isGroup ? presenceMap[c.otherUser._id as string]?.lastSeenAt : undefined
                  }
                />
              ))}
            </>
          )}

          <p className="mb-2 mt-6 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {search ? "Search results" : "All users"}
          </p>

          {filteredUsers.length === 0 ? (
            <div className="rounded-xl bg-muted/30 py-12 text-center text-sm text-muted-foreground">
              {search ? "No users found" : "No other users yet"}
            </div>
          ) : (
            filteredUsers.map((u: { _id: Id<"users">; name: string; imageUrl?: string }) => (
              <UserItem
                key={u._id}
                user={u}
                isOnline={onlineUserIds.includes(u._id)}
                lastSeenAt={presenceMap[u._id]?.lastSeenAt}
                onClick={() => handleSelectUser(u._id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function ConversationItem({
  name,
  isGroup,
  memberCount,
  otherUser,
  lastMessage,
  unreadCount,
  isSelected,
  onClick,
  isOnline,
  lastSeenAt,
}: {
  name: string;
  isGroup?: boolean;
  memberCount: number;
  otherUser: { _id: Id<"users"> | string; name: string; imageUrl?: string };
  lastMessage: { content: string; createdAt: number } | null;
  unreadCount: number;
  isSelected: boolean;
  onClick: () => void;
  isOnline: boolean;
  lastSeenAt?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition-all duration-200 hover:bg-accent hover:shadow-sm active:scale-[0.99]",
        isSelected && "bg-accent font-medium shadow-sm"
      )}
    >
      <div className="relative shrink-0">
        <Avatar size="sm" className="size-11 border-2 border-background shadow-sm">
          <AvatarImage src={otherUser.imageUrl} alt={name} />
          <AvatarFallback className="text-sm font-medium">{(name ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        {isOnline && (
          <span
            className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-background bg-green-500"
            aria-label="Online"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-medium">{name ?? "Chat"}{isGroup && memberCount > 0 && ` (${memberCount})`}</span>
          {lastMessage && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatShortTime(lastMessage.createdAt)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 flex-1 truncate text-sm leading-snug text-muted-foreground">
            {lastMessage?.content ?? (isOnline ? "Online" : lastSeenAt ? `Last seen ${formatRelativeTime(lastSeenAt)}` : "No messages yet")}
          </span>
          {unreadCount > 0 && (
            <Badge variant="default" className="h-5 min-w-5 shrink-0 rounded-full px-2 text-xs font-medium">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}

function UserItem({
  user,
  isOnline,
  lastSeenAt,
  onClick,
}: {
  user: { _id: Id<"users">; name: string; imageUrl?: string };
  isOnline: boolean;
  lastSeenAt?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition-all duration-200 hover:bg-accent hover:shadow-sm active:scale-[0.99]"
    >
      <div className="relative shrink-0">
        <Avatar size="sm" className="size-11 border-2 border-background shadow-sm">
          <AvatarImage src={user.imageUrl} alt={user.name} />
          <AvatarFallback className="text-sm font-medium">{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        {isOnline && (
          <span
            className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-background bg-green-500"
            aria-label="Online"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <span className="truncate font-medium">{user.name}</span>
        {!isOnline && lastSeenAt !== undefined && (
          <span className="block truncate text-xs text-muted-foreground">
            Last seen {formatRelativeTime(lastSeenAt)}
          </span>
        )}
      </div>
    </button>
  );
}
