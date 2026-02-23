"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type TypingIndicatorProps = {
  conversationId: Id<"conversations">;
};

export function TypingIndicator({ conversationId }: TypingIndicatorProps) {
  const typingUsers = useQuery(api.typing.getTypingUsers, { conversationId });
  const currentUser = useQuery(api.users.getCurrentUser);

  // Only show when others are typing, not when you are typing
  const othersTyping = (typingUsers ?? []).filter(
    (u: { _id: Id<"users">; name: string }) => u._id !== currentUser?._id
  );

  if (!othersTyping.length) return null;

  const names = othersTyping.map((u: { name: string }) => u.name).join(", ");
  return (
    <div className="flex shrink-0 items-center gap-2 px-4 py-2">
      <span className="flex gap-1">
        <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:0ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
      </span>
      <span className="text-sm text-muted-foreground">
        {names} {othersTyping.length === 1 ? "is" : "are"} typing...
      </span>
    </div>
  );
}
