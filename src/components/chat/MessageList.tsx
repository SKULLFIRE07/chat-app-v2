"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimestamp } from "@/lib/formatTimestamp";
import { ChevronDown, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const REACTION_EMOJIS = ["👍", "❤", "😂", "😮", "😢"] as const;

function ReactionPicker({
  x,
  y,
  messageId,
  onSelect,
}: {
  x: number;
  y: number;
  messageId: Id<"messages">;
  onSelect: () => void;
}) {
  const toggleReaction = useMutation(api.reactions.toggle);
  const handleClick = (emoji: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleReaction({ messageId, emoji });
    onSelect();
  };
  return (
    <div
      className="fixed z-50 flex gap-1 rounded-lg border bg-background px-2 py-1.5 shadow-lg"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={handleClick(emoji)}
          className="rounded p-1 text-lg transition-colors hover:bg-muted"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

type MessageListProps = {
  conversationId: Id<"conversations">;
};

export function MessageList({ conversationId }: MessageListProps) {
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
  } | null>(null);

  const currentUser = useQuery(api.users.getCurrentUser);

  const closeReactionMenu = useCallback(() => setReactionMenu(null), []);

  const handleScroll = () => {
    const el = viewportRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const nearBottom = scrollHeight - scrollTop - clientHeight < 100;
    if (nearBottom) {
      setShowNewMessagesButton(false);
      userScrolledUpRef.current = false;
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
    if (!messages) return;
    const prevLen = prevMessagesLengthRef.current;
    const newLen = messages.length;

    if (newLen > prevLen) {
      const lastMsg = messages[newLen - 1];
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

  if (!messages || messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
        <p className="text-muted-foreground">No messages yet</p>
        <p className="text-sm text-muted-foreground">
          Send a message to start the conversation
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={viewportRef}
        className="h-full overflow-y-auto overflow-x-hidden"
      >
        <div className="flex flex-col gap-4 p-4">
          {messages.map((m: {
            _id: Id<"messages">;
            content: string;
            senderName: string;
            senderImageUrl?: string;
            createdAt: number;
            deleted: boolean;
            senderId: Id<"users">;
          }) => (
            <MessageBubble
              key={m._id}
              message={m}
              isOwn={m.senderId === currentUser?._id}
              reactions={reactionsMap?.[m._id] ?? []}
              conversationId={conversationId}
              reactionsEnabled
              onContextMenu={(e, msgId) => {
                e.preventDefault();
                setReactionMenu({ x: e.clientX, y: e.clientY, messageId: msgId });
              }}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {reactionMenu && (
        <ReactionPicker
          x={reactionMenu.x}
          y={reactionMenu.y}
          messageId={reactionMenu.messageId}
          onSelect={closeReactionMenu}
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
  onContextMenu,
}: {
  message: {
    _id: Id<"messages">;
    content: string;
    senderName: string;
    senderImageUrl?: string;
    createdAt: number;
    deleted: boolean;
    senderId: Id<"users">;
  };
  isOwn: boolean;
  reactions: { emoji: string; count: number; hasReacted: boolean }[];
  conversationId: Id<"conversations">;
  reactionsEnabled?: boolean;
  onContextMenu?: (e: React.MouseEvent, messageId: Id<"messages">) => void;
}) {
  const softDelete = useMutation(api.messages.softDelete);
  const toggleReaction = useMutation(
    reactionsEnabled ? api.reactions.toggle : api.messages.softDelete
  );
  const [deleting, setDeleting] = useState(false);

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
      onContextMenu={
        !message.deleted && onContextMenu
          ? (e) => onContextMenu(e, message._id)
          : undefined
      }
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
          <p
            className={cn(
              "text-sm whitespace-pre-wrap break-words",
              message.deleted && "italic"
            )}
          >
            {message.content}
          </p>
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
        <span
          className={cn(
            "text-xs text-muted-foreground",
            isOwn && "text-right"
          )}
        >
          {formatTimestamp(message.createdAt)}
        </span>
      </div>
    </div>
  );
}
