import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Get or create a 1:1 conversation between current user and target user.
 */
export const getOrCreateConversation = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("User profile not found");

    if (args.otherUserId === me._id) {
      throw new Error("Cannot create conversation with yourself");
    }

    const myParticipations = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();

    for (const p of myParticipations) {
      const otherParticipants = await ctx.db
        .query("conversationParticipants")
        .withIndex("by_conversation", (q) => q.eq("conversationId", p.conversationId))
        .collect();

      if (otherParticipants.length === 1 && otherParticipants[0].userId === args.otherUserId) {
        return p.conversationId;
      }
    }

    const now = Date.now();
    const conversationId = await ctx.db.insert("conversations", {
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("conversationParticipants", {
      conversationId,
      userId: me._id,
      unreadCount: 0,
      joinedAt: now,
    });
    await ctx.db.insert("conversationParticipants", {
      conversationId,
      userId: args.otherUserId,
      unreadCount: 0,
      joinedAt: now,
    });

    return conversationId;
  },
});

/**
 * Get all conversations for current user with last message and other user info.
 */
export const getConversations = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return [];

    const myParticipations = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();

    const result = [];
    for (const p of myParticipations) {
      const conv = await ctx.db.get(p.conversationId);
      if (!conv) continue;

      const otherParticipants = await ctx.db
        .query("conversationParticipants")
        .withIndex("by_conversation", (q) => q.eq("conversationId", p.conversationId))
        .collect();
      const other = otherParticipants.find((op) => op.userId !== me._id);
      if (!other) continue;

      const otherUser = await ctx.db.get(other.userId);
      if (!otherUser) continue;

      const lastMessage = await ctx.db
        .query("messages")
        .withIndex("by_conversation_created", (q) =>
          q.eq("conversationId", p.conversationId)
        )
        .order("desc")
        .first();

      result.push({
        conversationId: p.conversationId,
        otherUser: {
          _id: otherUser._id,
          name: otherUser.name,
          imageUrl: otherUser.imageUrl,
        },
        lastMessage: lastMessage
          ? {
              content: lastMessage.deleted ? "[Message deleted]" : lastMessage.content,
              createdAt: lastMessage.createdAt,
              senderId: lastMessage.senderId,
            }
          : null,
        unreadCount: p.unreadCount,
        updatedAt: conv.updatedAt,
      });
    }

    result.sort((a, b) => b.updatedAt - a.updatedAt);
    return result;
  },
});

/**
 * Get a single conversation by ID (with participants).
 */
export const getConversation = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return null;

    const participants = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    const isParticipant = participants.some((p) => p.userId === me._id);
    if (!isParticipant) return null;

    const other = participants.find((p) => p.userId !== me._id);
    const otherUser = other ? await ctx.db.get(other.userId) : null;

    return {
      conversationId: args.conversationId,
      otherUser: otherUser
        ? { _id: otherUser._id, name: otherUser.name, imageUrl: otherUser.imageUrl }
        : null,
    };
  },
});
