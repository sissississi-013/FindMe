import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: { channel: v.string(), ownerId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const posts = args.channel === "mine" && args.ownerId
      ? await ctx.db.query("feedPosts").withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId!)).collect()
      : await ctx.db.query("feedPosts").withIndex("by_channel", (q) => q.eq("channel", args.channel)).collect();

    const hydrated = await Promise.all(posts.map(async (post) => {
      const remix = await ctx.db.get(post.remixId);
      return remix ? { ...post, remix } : null;
    }));
    return hydrated
      .filter((post): post is NonNullable<typeof post> => post !== null)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 40);
  },
});

export const publish = mutation({
  args: {
    remixPublicId: v.string(),
    ownerId: v.string(),
    channel: v.string(),
    caption: v.string(),
  },
  handler: async (ctx, args) => {
    const remix = await ctx.db
      .query("remixes")
      .withIndex("by_public_id", (q) => q.eq("publicId", args.remixPublicId))
      .unique();
    if (!remix || remix.ownerId !== args.ownerId) throw new Error("Remix not found");

    const existing = await ctx.db
      .query("feedPosts")
      .withIndex("by_remix_channel", (q) => q.eq("remixId", remix._id).eq("channel", args.channel))
      .unique();
    if (existing) return existing;

    const publicId = crypto.randomUUID();
    const id = await ctx.db.insert("feedPosts", {
      publicId,
      remixId: remix._id,
      ownerId: args.ownerId,
      channel: args.channel,
      caption: args.caption,
      createdAt: new Date().toISOString(),
    });
    return await ctx.db.get(id);
  },
});
