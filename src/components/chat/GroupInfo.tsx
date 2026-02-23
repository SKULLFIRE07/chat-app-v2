"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Info, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

type GroupInfoProps = {
  conversationId: Id<"conversations">;
  conversationName: string;
  onLeaveSuccess?: () => void;
  triggerClassName?: string;
};

export function GroupInfo({
  conversationId,
  conversationName,
  onLeaveSuccess,
  triggerClassName,
}: GroupInfoProps) {
  const [open, setOpen] = useState(false);
  const members = useQuery(
    api.conversations.getGroupMembers,
    open ? { conversationId } : "skip"
  );
  const leaveGroup = useMutation(api.conversations.leaveGroup);
  const currentUser = useQuery(api.users.getCurrentUser);

  const handleLeave = async () => {
    try {
      await leaveGroup({ conversationId });
      onLeaveSuccess?.();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("shrink-0", triggerClassName)}
          aria-label="Group info"
        >
          <Info className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>{conversationName}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            {members?.length ?? 0} member{(members?.length ?? 0) !== 1 ? "s" : ""}
          </p>
        </DialogHeader>
        <div className="max-h-64 overflow-y-auto rounded-lg border border-border/80 p-2">
          <div className="flex flex-col gap-1">
            {members?.map((m) => (
              <div
                key={m._id}
                className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted/50"
              >
                <Avatar size="sm" className="size-10 shrink-0">
                  <AvatarImage src={m.imageUrl} alt={m.name} />
                  <AvatarFallback className="text-sm">
                    {m.name?.slice(0, 2).toUpperCase() ?? "?"}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate font-medium">{m.name}</span>
                {m._id === currentUser?._id && (
                  <span className="ml-auto text-xs text-muted-foreground">You</span>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-border/80 pt-4">
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={handleLeave}
          >
            <LogOut className="mr-2 size-4" />
            Leave group
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
