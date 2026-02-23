"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type ForwardModalProps = {
  open: boolean;
  onClose: () => void;
  messageId: Id<"messages">;
  messageContent: string;
  currentConversationId: Id<"conversations">;
  onForwarded?: () => void;
};

export function ForwardModal({
  open,
  onClose,
  messageId,
  messageContent,
  currentConversationId,
  onForwarded,
}: ForwardModalProps) {
  const conversations = useQuery(api.conversations.getConversations);
  const forwardMessage = useMutation(api.messages.forward);

  const targetConversations =
    conversations?.filter(
      (c: { conversationId: Id<"conversations"> }) =>
        c.conversationId !== currentConversationId
    ) ?? [];

  const handleSelect = async (targetId: Id<"conversations">) => {
    try {
      await forwardMessage({
        messageId,
        targetConversationId: targetId,
      });
      onForwarded?.();
      onClose();
    } catch (e) {
      console.error("Forward failed:", e);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Forward to</DialogTitle>
        </DialogHeader>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          &quot;{messageContent}&quot;
        </p>
        <ScrollArea className="max-h-64">
          <div className="space-y-1 pr-4">
            {targetConversations.map(
              (c: {
                conversationId: Id<"conversations">;
                name: string;
                otherUser: { imageUrl?: string };
              }) => (
                <button
                  key={c.conversationId}
                  type="button"
                  onClick={() => handleSelect(c.conversationId)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent"
                >
                  <Avatar size="sm" className="size-10">
                    <AvatarImage src={c.otherUser?.imageUrl} />
                    <AvatarFallback>{c.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="truncate font-medium">{c.name}</span>
                </button>
              )
            )}
          </div>
        </ScrollArea>
        {targetConversations.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No other conversations to forward to
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
