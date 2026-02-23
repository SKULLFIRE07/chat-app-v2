"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type TypingIndicatorProps = {
  conversationId: Id<"conversations">;
};

export function TypingIndicator({ conversationId }: TypingIndicatorProps) {
  const typingUsers = useQuery(api.typing.getTypingUsers, { conversationId });

  if (!typingUsers?.length) return null;

  const names = typingUsers.map((u: { name: string }) => u.name).join(", ");
  return (
    <div className="shrink-0 px-4 py-1 text-sm text-muted-foreground">
      {names} {typingUsers.length === 1 ? "is" : "are"} typing...
    </div>
  );
}
