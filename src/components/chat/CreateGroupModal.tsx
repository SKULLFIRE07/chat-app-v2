"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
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
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Users } from "lucide-react";

type CreateGroupModalProps = {
  users: { _id: Id<"users">; name: string; imageUrl?: string }[];
  onCreated: (conversationId: Id<"conversations">) => void;
  onCloseSidebar?: () => void;
};

export function CreateGroupModal({
  users,
  onCreated,
  onCloseSidebar,
}: CreateGroupModalProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<Id<"users">>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const createGroup = useMutation(api.conversations.createGroup);

  const toggleUser = (userId: Id<"users">) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Group name is required");
      return;
    }
    if (selectedIds.size < 1) {
      setError("Select at least 1 member");
      return;
    }
    try {
      const conversationId = await createGroup({
        name: trimmed,
        memberIds: Array.from(selectedIds),
      });
      setOpen(false);
      setName("");
      setSelectedIds(new Set());
      onCreated(conversationId);
      onCloseSidebar?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-start gap-2">
          <Users className="size-4" />
          New group
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create group chat</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Group name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Team Alpha"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Members</label>
            <div className="mt-2 max-h-48 space-y-2 overflow-y-auto">
              {users.length === 0 ? (
                <p className="text-sm text-muted-foreground">No other users yet</p>
              ) : (
                users.map((u) => (
                  <label
                    key={u._id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"
                  >
                    <Checkbox
                      checked={selectedIds.has(u._id)}
                      onCheckedChange={() => toggleUser(u._id)}
                    />
                    <span className="text-sm">{u.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" className="w-full">
            Create group
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
