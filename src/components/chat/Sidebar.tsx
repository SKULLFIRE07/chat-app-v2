"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatTimestamp, formatRelativeTime } from "@/lib/formatTimestamp";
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
      <div className="border-b p-3">
        <h2 className="mb-3 text-lg font-semibold">Chat</h2>
        <CreateGroupModal
          users={users ?? []}
          onCreated={handleGroupCreated}
          onCloseSidebar={onCloseSidebar}
        />
        <div className="relative mt-2">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-1 p-2">
          {conversations === undefined && (
            <div className="space-y-2 p-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2.5">
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {filteredConversations.length > 0 && (
            <>
              <p className="mb-2 px-2 text-xs font-medium text-muted-foreground">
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

          <p className="mb-2 mt-4 px-2 text-xs font-medium text-muted-foreground">
            {search ? "Search results" : "All users"}
          </p>

          {filteredUsers.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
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
      </ScrollArea>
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
        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent",
        isSelected && "bg-accent"
      )}
    >
      <div className="relative shrink-0">
        <Avatar size="sm" className="size-10">
          <AvatarImage src={otherUser.imageUrl} alt={name} />
          <AvatarFallback>{(name ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        {isOnline && (
          <span
            className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-green-500"
            aria-label="Online"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <div className="min-w-0 flex-1">
            <span className="truncate font-medium">{name ?? "Chat"}</span>
            {isGroup && memberCount > 0 && (
              <span className="ml-1 text-xs text-muted-foreground">
                ({memberCount})
              </span>
            )}
          </div>
          {lastMessage && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatTimestamp(lastMessage.createdAt)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-1">
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {lastMessage?.content ?? (isOnline ? "Online" : lastSeenAt ? `Last seen ${formatRelativeTime(lastSeenAt)}` : "No messages yet")}
          </span>
          {unreadCount > 0 && (
            <Badge variant="default" className="h-5 min-w-5 px-1.5 text-xs">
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
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent"
    >
      <div className="relative shrink-0">
        <Avatar size="sm" className="size-10">
          <AvatarImage src={user.imageUrl} alt={user.name} />
          <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        {isOnline && (
          <span
            className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-green-500"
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
