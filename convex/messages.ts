import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Send a message. Updates conversation.updatedAt, increments unread for other participants.
 */
export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("User profile not found");

    const participants = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    const isParticipant = participants.some((p) => p.userId === me._id);
    if (!isParticipant) throw new Error("Not a participant of this conversation");

    const content = args.content.trim();
    if (!content) throw new Error("Message cannot be empty");

    const now = Date.now();

    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: me._id,
      content,
      deleted: false,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(args.conversationId, {
      updatedAt: now,
    });

    for (const p of participants) {
      if (p.userId !== me._id) {
        await ctx.db.patch(p._id, {
          unreadCount: p.unreadCount + 1,
        });
      }
    }

    return messageId;
  },
});

/**
 * Get messages for a conversation (paginated, most recent first for infinite scroll).
 */
export const list = query({
  args: {
    conversationId: v.id("conversations"),
    limit: v.optional(v.number()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { messages: [], nextCursor: null };

    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return { messages: [], nextCursor: null };

    const participants = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .collect();
    const isParticipant = participants.some((p) => p.userId === me._id);
    if (!isParticipant) return { messages: [], nextCursor: null };

    const limit = args.limit ?? 50;
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation_created", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("desc")
      .take(limit + 1);

    const hasMore = messages.length > limit;
    const toReturn = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? toReturn[toReturn.length - 1]._id : null;

    const withSender = await Promise.all(
      toReturn.map(async (m) => {
        const sender = await ctx.db.get(m.senderId);
        return {
          _id: m._id,
          content: m.deleted ? "This message was deleted" : m.content,
          senderId: m.senderId,
          senderName: sender?.name ?? "Unknown",
          senderImageUrl: sender?.imageUrl,
          createdAt: m.createdAt,
          deleted: m.deleted,
        };
      })
    );

    return {
      messages: withSender.reverse(),
      nextCursor,
    };
  },
});

/**
 * Soft delete a message (only sender can delete).
 */
export const softDelete = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("User profile not found");

    const msg = await ctx.db.get(args.messageId);
    if (!msg) throw new Error("Message not found");
    if (msg.senderId !== me._id) throw new Error("Can only delete own messages");

    await ctx.db.patch(args.messageId, {
      content: "[Message deleted]",
      deleted: true,
      updatedAt: Date.now(),
    });
  },
});
