"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimestamp, formatDayLabel, formatExactTimestamp } from "@/lib/formatTimestamp";
import { ChevronDown, Trash2, Pencil, Forward } from "lucide-react";
import { cn } from "@/lib/utils";
import { ForwardModal } from "./ForwardModal";
import { FirstMessageCelebration } from "./FirstMessageCelebration";

const REACTION_EMOJIS = ["👍", "❤", "😂", "😮", "😢"] as const;

const CONTEXT_MENU_PADDING = 12;
const CONTEXT_MENU_WIDTH = 240;
const CONTEXT_MENU_HEIGHT = 220;
const CONTEXT_MENU_OFFSET = 8;
const SIDEBAR_WIDTH_DESKTOP = 288; // w-72 = 18rem

function getMenuPositionLeftOfMessage(e: React.MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const y = rect.top + rect.height / 2 - CONTEXT_MENU_HEIGHT / 2;
  const xLeft = rect.left - CONTEXT_MENU_WIDTH - CONTEXT_MENU_OFFSET;
  const xRight = rect.right + CONTEXT_MENU_OFFSET;
  const minX = vw >= 768 ? SIDEBAR_WIDTH_DESKTOP : CONTEXT_MENU_PADDING;
  // Prefer left of message; if that would overlap sidebar (desktop), show to the right instead
  let x =
    xLeft >= minX
      ? xLeft
      : xRight + CONTEXT_MENU_WIDTH <= vw - CONTEXT_MENU_PADDING
        ? xRight
        : xLeft;
  x = Math.max(minX, Math.min(x, vw - CONTEXT_MENU_WIDTH - CONTEXT_MENU_PADDING));
  return {
    x,
    y: Math.max(CONTEXT_MENU_PADDING, Math.min(y, vh - CONTEXT_MENU_HEIGHT - CONTEXT_MENU_PADDING)),
  };
}

function MessageContextMenu({
  x,
  y,
  messageId,
  messageContent,
  senderName,
  canEdit,
  onSelect,
  onForward,
  onEdit,
  onReply,
}: {
  x: number;
  y: number;
  messageId: Id<"messages">;
  messageContent: string;
  conversationId: Id<"conversations">;
  isOwn: boolean;
  senderName: string;
  canEdit: boolean;
  onSelect: () => void;
  onForward: () => void;
  onEdit: () => void;
  onReply?: () => void;
}) {
  const toggleReaction = useMutation(api.reactions.toggle);
  const handleEmoji = (emoji: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleReaction({ messageId, emoji });
    onSelect();
  };
  const menu = (
    <div
      className="fixed z-[9999] flex min-w-[160px] flex-col gap-0 rounded-xl border border-border/80 bg-popover p-2 shadow-xl"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-center gap-1">
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={handleEmoji(emoji)}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[1.25rem] leading-none transition-colors hover:bg-muted"
          >
            {emoji}
          </button>
        ))}
      </div>
      <div className="my-1 border-t border-border/80" />
      <div className="flex flex-col gap-0.5">
        {onReply && (
          <button
            type="button"
            onClick={() => {
              onReply();
              onSelect();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
          >
            <svg className="size-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
            Reply
          </button>
        )}
        {canEdit && (
          <button
            type="button"
            onClick={() => {
              onEdit();
              onSelect();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
          >
            <Pencil className="size-4 shrink-0" />
            Edit
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onForward();
            onSelect();
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
        >
          <Forward className="size-4 shrink-0" />
          Forward
        </button>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(menu, document.body) : menu;
}

type MessageListProps = {
  conversationId: Id<"conversations">;
  searchQuery?: string;
  searchResults?: { _id: Id<"messages">; content: string; senderName: string; senderId: Id<"users">; createdAt: number; editedAt?: number }[];
  onReply?: (msg: { _id: Id<"messages">; content: string; senderName: string }) => void;
};

export function MessageList({
  conversationId,
  searchQuery,
  searchResults,
  onReply,
}: MessageListProps) {
  const data = useQuery(api.messages.list, { conversationId, limit: 50 });
  const conversation = useQuery(api.conversations.getConversation, { conversationId });
  const reactionsMap = useQuery(api.reactions.getByConversation, { conversationId }) ?? {};
  const messages = data?.messages ?? [];
  const isLoading = data === undefined;

  const viewportRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevMessagesLengthRef = useRef(0);
  const userScrolledUpRef = useRef(false);
  const hasShownFirstMessageCelebrationRef = useRef(false);
  const [showNewMessagesButton, setShowNewMessagesButton] = useState(false);
  const [reactionMenu, setReactionMenu] = useState<{
    x: number;
    y: number;
    messageId: Id<"messages">;
    messageContent: string;
    senderName: string;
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
    hasShownFirstMessageCelebrationRef.current = false;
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
        queueMicrotask(() => {
          setShowNewMessagesButton(false);
          userScrolledUpRef.current = false;
        });
      } else if (userScrolledUpRef.current) {
        queueMicrotask(() => setShowNewMessagesButton(true));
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
      <div className="flex flex-1 flex-col gap-6 p-6 animate-in fade-in-0 duration-300">
        <div className="flex justify-center py-2">
          <Skeleton className="h-5 w-24 rounded-full animate-pulse" />
        </div>
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div
            key={i}
            className={cn(
              "flex gap-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-300",
              i % 2 === 0 && "flex-row-reverse"
            )}
            style={{ animationDelay: `${i * 50}ms`, animationFillMode: "backwards" }}
          >
            <Skeleton className="size-10 shrink-0 rounded-full animate-pulse" />
            <div className={cn("flex flex-1 flex-col gap-2", i % 2 === 0 && "items-end")}>
              <Skeleton className={cn("h-14 rounded-2xl animate-pulse", i % 2 === 0 ? "w-2/3" : "w-3/4")} />
              <Skeleton className="h-3 w-20 animate-pulse" />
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
        <div className="flex flex-1 flex-col items-center justify-center gap-8 p-12 text-center animate-in fade-in-0 duration-500">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/5 blur-2xl" />
            <div className="relative rounded-2xl bg-gradient-to-br from-muted to-muted/50 p-8 shadow-inner">
              <svg className="size-16 text-primary/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-lg font-semibold text-foreground">No messages yet</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Say hello! Type a message below to start the conversation
            </p>
          </div>
        </div>
      );
    }
  }

  function groupMessagesWithDaySeparators(
    msgs: typeof messages
  ): Array<{ type: "separator"; label: string } | { type: "message"; message: (typeof messages)[0] }> {
    const result: Array<{ type: "separator"; label: string } | { type: "message"; message: (typeof messages)[0] }> = [];
    let lastDay = "";
    for (const m of msgs) {
      const dayKey = new Date(m.createdAt).toDateString();
      if (dayKey !== lastDay) {
        lastDay = dayKey;
        result.push({ type: "separator", label: formatDayLabel(m.createdAt) });
      }
      result.push({ type: "message", message: m });
    }
    return result;
  }

  const isFirstMessageFromMe =
    messages.length === 1 &&
    (messages[0] as { senderId: Id<"users"> })?.senderId === currentUser?._id;
  const showFirstMessageCelebration =
    isFirstMessageFromMe && !hasShownFirstMessageCelebrationRef.current;

  if (showFirstMessageCelebration) {
    hasShownFirstMessageCelebrationRef.current = true;
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={viewportRef}
        className="h-full overflow-y-auto overflow-x-hidden"
      >
        <div className="flex flex-col gap-5 px-4 py-6">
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
                  isGroup={conversation?.isGroup ?? false}
                  reactions={reactionsMap?.[m._id] ?? []}
                  conversationId={conversationId}
                  reactionsEnabled
                  isEditing={editingMessageId === m._id}
                  onCancelEdit={() => setEditingMessageId(null)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    const { x, y } = getMenuPositionLeftOfMessage(e);
                    setReactionMenu({
                      x,
                      y,
                      messageId: m._id,
                      messageContent: m.content,
                      senderName: m.senderName,
                      isOwn: m.senderId === currentUser?._id,
                      deleted: false,
                    });
                  }}
                  onForward={() =>
                    setForwardModal({ messageId: m._id, messageContent: m.content })
                  }
                  onEditRequest={() => setEditingMessageId(m._id)}
                  onReply={onReply ? () => onReply({ _id: m._id, content: m.content, senderName: m.senderName }) : undefined}
                />
              ))}
            </>
          ) : (
            <>
          {groupMessagesWithDaySeparators(messages).map((item) =>
            item.type === "separator" ? (
              <div
                key={item.label}
                className="flex items-center gap-3 py-2"
              >
                <div className="flex-1 border-t border-border/80" />
                <span className="shrink-0 px-3 text-xs font-medium text-muted-foreground">
                  {item.label}
                </span>
                <div className="flex-1 border-t border-border/80" />
              </div>
            ) : (
              (() => {
                const m = item.message;
                return (
                  <MessageBubble
                    key={m._id}
                    message={m}
                    isOwn={m.senderId === currentUser?._id}
                    isGroup={conversation?.isGroup ?? false}
                    reactions={reactionsMap?.[m._id] ?? []}
                    conversationId={conversationId}
                    reactionsEnabled
                    isEditing={editingMessageId === m._id}
                    onCancelEdit={() => setEditingMessageId(null)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (m.deleted) return;
                      const { x, y } = getMenuPositionLeftOfMessage(e);
                      setReactionMenu({
                        x,
                        y,
                        messageId: m._id,
                        messageContent: m.content,
                        senderName: m.senderName,
                        isOwn: m.senderId === currentUser?._id,
                        deleted: m.deleted,
                      });
                    }}
                    onForward={() =>
                      setForwardModal({ messageId: m._id, messageContent: m.content })
                    }
                    onEditRequest={() => setEditingMessageId(m._id)}
                    onReply={onReply ? () => onReply({ _id: m._id, content: m.content, senderName: m.senderName }) : undefined}
                  />
                );
              })()
            )
          )}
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
          senderName={reactionMenu.senderName}
          canEdit={reactionMenu.isOwn && !reactionMenu.deleted}
          onSelect={closeReactionMenu}
          onEdit={() => setEditingMessageId(reactionMenu.messageId)}
          onForward={() => {
            setForwardModal({
              messageId: reactionMenu.messageId,
              messageContent: reactionMenu.messageContent,
            });
          }}
          onReply={
            onReply && !reactionMenu.deleted
              ? () => onReply({ _id: reactionMenu.messageId, content: reactionMenu.messageContent, senderName: reactionMenu.senderName })
              : undefined
          }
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
      {showFirstMessageCelebration && <FirstMessageCelebration />}
      {showNewMessagesButton && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2">
          <Button
            size="sm"
            variant="secondary"
            onClick={scrollToBottom}
            className="rounded-full shadow-lg"
          >
            <ChevronDown className="mr-1.5 size-4" />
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
  isGroup = false,
  reactions,
  reactionsEnabled = false,
  isEditing = false,
  onCancelEdit,
  onContextMenu,
  onReply,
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
    replyTo?: { content: string; senderName: string };
    readStatus?: { delivered: boolean; seen: boolean };
  };
  isOwn: boolean;
  isGroup?: boolean;
  reactions: { emoji: string; count: number; hasReacted: boolean }[];
  conversationId?: Id<"conversations">;
  reactionsEnabled?: boolean;
  isEditing?: boolean;
  onCancelEdit?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onReply?: () => void;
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
  const touchStartX = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!onReply || message.deleted) return;
    const delta = touchStartX.current - e.changedTouches[0].clientX;
    if (delta > 60) onReply(); // swipe left
  };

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
        "group flex gap-3 animate-in fade-in-0 slide-in-from-bottom-1 duration-300",
        isOwn && "flex-row-reverse"
      )}
      onContextMenu={!message.deleted && onContextMenu ? onContextMenu : undefined}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Avatar size="sm" className={cn("size-10 shrink-0 border-2 border-background shadow-md", isGroup ? "opacity-100" : "opacity-100")}>
        <AvatarImage src={message.senderImageUrl} alt={message.senderName} />
        <AvatarFallback>{message.senderName?.slice(0, 2).toUpperCase() ?? "?"}</AvatarFallback>
      </Avatar>
      <div
        className={cn(
          "flex max-w-[70%] flex-col gap-1",
          isOwn && "items-end"
        )}
      >
        {isGroup && !isOwn && (
          <span className="px-1 text-xs font-medium text-muted-foreground">{message.senderName}</span>
        )}
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 shadow-md transition-shadow hover:shadow-lg",
            isOwn
              ? "rounded-br-md bg-primary text-primary-foreground"
              : "rounded-bl-md bg-muted"
          )}
        >
          {message.replyTo && (
            <div className={cn("mb-2 border-l-2 pl-2", isOwn ? "border-primary-foreground/40" : "border-muted-foreground/40")}>
              <p className="text-xs font-medium opacity-80">{message.replyTo.senderName}</p>
              <p className="truncate text-xs opacity-70">{message.replyTo.content}</p>
            </div>
          )}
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
                "text-[15px] leading-relaxed whitespace-pre-wrap break-words",
                message.deleted && "italic text-muted-foreground"
              )}
            >
              {message.content}
            </p>
          )}
        </div>
        <div className={cn("flex flex-wrap items-center gap-1", isOwn && "justify-end")}>
          {reactionsEnabled && reactions.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => {
                    if (message.deleted) return;
                    const args = { messageId: message._id, emoji: r.emoji };
                    (toggleReaction as (a: typeof args) => void)(args);
                  }}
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
            <div className="flex flex-wrap items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              {reactionsEnabled && (
                <div className="flex gap-0.5 rounded-full bg-background/80 px-1 py-0.5 shadow-sm">
                  {REACTION_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        const args = { messageId: message._id, emoji };
                        (toggleReaction as (a: { messageId: Id<"messages">; emoji: string }) => void)(args);
                      }}
                      className="rounded p-0.5 text-base leading-none transition-transform hover:scale-125"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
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
          <span title={formatExactTimestamp(message.createdAt)} className="cursor-default">
            {formatTimestamp(message.createdAt)}
          </span>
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
