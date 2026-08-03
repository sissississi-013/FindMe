import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listMine = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("remixes")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .collect();
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20);
  },
});

export const save = mutation({
  args: {
    ownerId: v.string(),
    title: v.string(),
    dayLabel: v.string(),
    primaryArtist: v.string(),
    clipIds: v.array(v.string()),
    videoUrl: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.ownerId.trim() || args.clipIds.length === 0) throw new Error("A profile and at least one clip are required");
    const now = new Date().toISOString();
    const publicId = crypto.randomUUID();
    const id = await ctx.db.insert("remixes", { ...args, publicId, createdAt: now, updatedAt: now });
    const saved = await ctx.db.get(id);
    if (!saved) throw new Error("Remix was not saved");
    return saved;
  },
});
