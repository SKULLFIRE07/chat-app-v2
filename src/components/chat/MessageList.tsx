"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimestamp } from "@/lib/formatTimestamp";
import { ChevronDown, Trash2, Pencil, Forward } from "lucide-react";
import { cn } from "@/lib/utils";
import { ForwardModal } from "./ForwardModal";

const REACTION_EMOJIS = ["👍", "❤", "😂", "😮", "😢"] as const;

function MessageContextMenu({
  x,
  y,
  messageId,
  canEdit,
  onSelect,
  onForward,
  onEdit,
}: {
  x: number;
  y: number;
  messageId: Id<"messages">;
  messageContent: string;
  conversationId: Id<"conversations">;
  isOwn: boolean;
  canEdit: boolean;
  onSelect: () => void;
  onForward: () => void;
  onEdit: () => void;
}) {
  const toggleReaction = useMutation(api.reactions.toggle);
  const handleEmoji = (emoji: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleReaction({ messageId, emoji });
    onSelect();
  };
  return (
    <div
      className="fixed z-50 flex flex-col gap-1 rounded-lg border bg-background p-2 shadow-lg"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex gap-1">
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={handleEmoji(emoji)}
            className="rounded p-1 text-lg transition-colors hover:bg-muted"
          >
            {emoji}
          </button>
        ))}
      </div>
      <div className="my-1 border-t" />
      {canEdit && (
        <button
          type="button"
          onClick={() => {
            onEdit();
            onSelect();
          }}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted"
        >
          <Pencil className="size-4" />
          Edit
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          onForward();
          onSelect();
        }}
        className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted"
      >
        <Forward className="size-4" />
        Forward
      </button>
    </div>
  );
}

type MessageListProps = {
  conversationId: Id<"conversations">;
  searchQuery?: string;
  searchResults?: { _id: Id<"messages">; content: string; senderName: string; senderId: Id<"users">; createdAt: number; editedAt?: number }[];
};

export function MessageList({
  conversationId,
  searchQuery,
  searchResults,
}: MessageListProps) {
  const data = useQuery(api.messages.list, { conversationId, limit: 50 });
  const reactionsMap = useQuery(api.reactions.getByConversation, { conversationId }) ?? {};
  const messages = data?.messages ?? [];
  const isLoading = data === undefined;

  const viewportRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevMessagesLengthRef = useRef(0);
  const userScrolledUpRef = useRef(false);
  const [showNewMessagesButton, setShowNewMessagesButton] = useState(false);
  const [reactionMenu, setReactionMenu] = useState<{
    x: number;
    y: number;
    messageId: Id<"messages">;
    messageContent: string;
    isOwn: boolean;
    deleted: boolean;
  } | null>(null);
  const [forwardModal, setForwardModal] = useState<{
    messageId: Id<"messages">;
    messageContent: string;
  } | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<Id<"messages"> | null>(null);

  const currentUser = useQuery(api.users.getCurrentUser);
  const markAsRead = useMutation(api.conversationParticipants.markAsRead);

  const closeReactionMenu = useCallback(() => setReactionMenu(null), []);

  const lastMessageIdRef = useRef<Id<"messages"> | null>(null);

  const handleScroll = () => {
    const el = viewportRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const nearBottom = scrollHeight - scrollTop - clientHeight < 100;
    if (nearBottom) {
      setShowNewMessagesButton(false);
      userScrolledUpRef.current = false;
      if (lastMessageIdRef.current) {
        markAsRead({ conversationId, lastReadMessageId: lastMessageIdRef.current });
      }
    } else {
      userScrolledUpRef.current = true;
    }
  };

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [conversationId]);

  useEffect(() => {
    if (!reactionMenu) return;
    const onClick = () => closeReactionMenu();
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [reactionMenu, closeReactionMenu]);

  useEffect(() => {
    if (!messages || messages.length === 0) return;
    const lastMsg = messages[messages.length - 1] as { _id: Id<"messages">; senderId: Id<"users"> };
    lastMessageIdRef.current = lastMsg._id;
    markAsRead({ conversationId, lastReadMessageId: lastMsg._id });
  }, [messages, conversationId, markAsRead]);

  useEffect(() => {
    if (!messages) return;
    const prevLen = prevMessagesLengthRef.current;
    const newLen = messages.length;

    if (newLen > prevLen) {
      const lastMsg = messages[newLen - 1] as { _id: Id<"messages">; senderId: Id<"users"> };
      const isFromMe = lastMsg?.senderId === currentUser?._id;
      if (isFromMe) {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        setShowNewMessagesButton(false);
        userScrolledUpRef.current = false;
      } else if (userScrolledUpRef.current) {
        setShowNewMessagesButton(true);
      } else {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
    prevMessagesLengthRef.current = newLen;
  }, [messages, currentUser?._id]);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowNewMessagesButton(false);
    userScrolledUpRef.current = false;
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={cn(
              "flex gap-3",
              i % 2 === 0 && "flex-row-reverse"
            )}
          >
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-12 w-3/4 rounded-2xl" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const showSearchResults = searchQuery && searchResults && searchResults.length > 0;

  if (!messages || messages.length === 0) {
    if (!showSearchResults) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
          <p className="text-muted-foreground">No messages yet</p>
          <p className="text-sm text-muted-foreground">
            Send a message to start the conversation
          </p>
        </div>
      );
    }
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={viewportRef}
        className="h-full overflow-y-auto overflow-x-hidden"
      >
        <div className="flex flex-col gap-4 p-4">
          {showSearchResults ? (
            <>
              <p className="text-xs font-medium text-muted-foreground">
                Search results for &quot;{searchQuery}&quot;
              </p>
              {searchResults!.map((m) => (
                <MessageBubble
                  key={m._id}
                  message={{
                    ...m,
                    senderImageUrl: undefined,
                    deleted: false,
                    readStatus: undefined,
                    editedAt: m.editedAt,
                  }}
                  isOwn={m.senderId === currentUser?._id}
                  reactions={reactionsMap?.[m._id] ?? []}
                  conversationId={conversationId}
                  reactionsEnabled
                  isEditing={editingMessageId === m._id}
                  onCancelEdit={() => setEditingMessageId(null)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setReactionMenu({
                      x: e.clientX,
                      y: e.clientY,
                      messageId: m._id,
                      messageContent: m.content,
                      isOwn: m.senderId === currentUser?._id,
                      deleted: false,
                    });
                  }}
                  onForward={() =>
                    setForwardModal({ messageId: m._id, messageContent: m.content })
                  }
                  onEditRequest={() => setEditingMessageId(m._id)}
                />
              ))}
            </>
          ) : (
            <>
          {messages.map((m: {
            _id: Id<"messages">;
            content: string;
            senderName: string;
            senderImageUrl?: string;
            createdAt: number;
            deleted: boolean;
            senderId: Id<"users">;
            editedAt?: number;
            readStatus?: { delivered: boolean; seen: boolean };
          }) => (
            <MessageBubble
              key={m._id}
              message={m}
              isOwn={m.senderId === currentUser?._id}
              reactions={reactionsMap?.[m._id] ?? []}
              conversationId={conversationId}
              reactionsEnabled
              isEditing={editingMessageId === m._id}
              onCancelEdit={() => setEditingMessageId(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                if (m.deleted) return;
                setReactionMenu({
                  x: e.clientX,
                  y: e.clientY,
                  messageId: m._id,
                  messageContent: m.content,
                  isOwn: m.senderId === currentUser?._id,
                  deleted: m.deleted,
                });
              }}
              onForward={() =>
                setForwardModal({ messageId: m._id, messageContent: m.content })
              }
              onEditRequest={() => setEditingMessageId(m._id)}
            />
          ))}
            </>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {reactionMenu && (
        <MessageContextMenu
          x={reactionMenu.x}
          y={reactionMenu.y}
          messageId={reactionMenu.messageId}
          messageContent={reactionMenu.messageContent}
          conversationId={conversationId}
          isOwn={reactionMenu.isOwn}
          canEdit={reactionMenu.isOwn && !reactionMenu.deleted}
          onSelect={closeReactionMenu}
          onEdit={() => setEditingMessageId(reactionMenu.messageId)}
          onForward={() => {
            setForwardModal({
              messageId: reactionMenu.messageId,
              messageContent: reactionMenu.messageContent,
            });
          }}
        />
      )}
      {forwardModal && (
        <ForwardModal
          open
          onClose={() => setForwardModal(null)}
          messageId={forwardModal.messageId}
          messageContent={forwardModal.messageContent}
          currentConversationId={conversationId}
        />
      )}
      {showNewMessagesButton && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2">
          <Button
            size="sm"
            variant="secondary"
            onClick={scrollToBottom}
            className="shadow-md"
          >
            <ChevronDown className="mr-1 size-4" />
            New messages
          </Button>
        </div>
      )}
    </div>
  );
}

function MessageBubble({
  message,
  isOwn,
  reactions,
  conversationId,
  reactionsEnabled = false,
  isEditing = false,
  onCancelEdit,
  onContextMenu,
  onForward,
  onEditRequest,
}: {
  message: {
    _id: Id<"messages">;
    content: string;
    senderName: string;
    senderImageUrl?: string;
    createdAt: number;
    deleted: boolean;
    senderId: Id<"users">;
    editedAt?: number;
    readStatus?: { delivered: boolean; seen: boolean };
  };
  isOwn: boolean;
  reactions: { emoji: string; count: number; hasReacted: boolean }[];
  conversationId: Id<"conversations">;
  reactionsEnabled?: boolean;
  isEditing?: boolean;
  onCancelEdit?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onForward?: () => void;
  onEditRequest?: () => void;
}) {
  const softDelete = useMutation(api.messages.softDelete);
  const editMessage = useMutation(api.messages.edit);
  const toggleReaction = useMutation(
    reactionsEnabled ? api.reactions.toggle : api.messages.softDelete
  );
  const [deleting, setDeleting] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEditing) setEditText(message.content);
  }, [isEditing, message.content]);

  const handleSaveEdit = async () => {
    if (!isOwn || message.deleted || editText.trim() === message.content) {
      onCancelEdit?.();
      return;
    }
    setSaving(true);
    try {
      await editMessage({ messageId: message._id, content: editText.trim() });
      onCancelEdit?.();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (message.deleted || !isOwn || deleting) return;
    setDeleting(true);
    try {
      await softDelete({ messageId: message._id });
    } catch {
      setDeleting(false);
    }
  };

  return (
    <div
      className={cn(
        "group flex gap-3",
        isOwn && "flex-row-reverse"
      )}
      onContextMenu={!message.deleted && onContextMenu ? onContextMenu : undefined}
    >
      <Avatar size="sm" className="size-8 shrink-0">
        <AvatarImage src={message.senderImageUrl} alt={message.senderName} />
        <AvatarFallback>{message.senderName.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div
        className={cn(
          "flex max-w-[75%] flex-col gap-0.5",
          isOwn && "items-end"
        )}
      >
        <div
          className={cn(
            "rounded-2xl px-4 py-2",
            isOwn
              ? "bg-primary text-primary-foreground"
              : "bg-muted"
          )}
        >
          {isEditing && isOwn && !message.deleted ? (
            <div className="space-y-2">
              <Input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="min-w-48 bg-background/80 text-sm"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSaveEdit();
                  }
                  if (e.key === "Escape") onCancelEdit?.();
                }}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleSaveEdit}
                  disabled={saving || editText.trim() === message.content}
                >
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={onCancelEdit}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p
              className={cn(
                "text-sm whitespace-pre-wrap break-words",
                message.deleted && "italic"
              )}
            >
              {message.content}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {reactionsEnabled && reactions.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() =>
                    !message.deleted &&
                    toggleReaction({ messageId: message._id, emoji: r.emoji })
                  }
                  disabled={message.deleted}
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-xs transition-colors",
                    r.hasReacted ? "bg-primary/20" : "hover:bg-muted"
                  )}
                >
                  {r.emoji} {r.count}
                </button>
              ))}
            </div>
          )}
          {!message.deleted && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {isOwn && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded p-0.5 text-destructive hover:bg-destructive/10"
                  aria-label="Delete message"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 text-xs text-muted-foreground",
            isOwn && "flex-row-reverse"
          )}
        >
          <span>{formatTimestamp(message.createdAt)}</span>
          {message.editedAt && (
            <span className="italic">Edited</span>
          )}
          {isOwn && message.readStatus && !message.deleted && (
            <span
              className={message.readStatus.seen ? "text-primary" : ""}
              title={message.readStatus.seen ? "Seen" : "Delivered"}
              aria-label={message.readStatus.seen ? "Seen" : "Delivered"}
            >
              {message.readStatus.seen ? "✓✓" : "✓"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
