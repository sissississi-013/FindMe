import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";

export const listPresence = query({
  args: { crewId: v.id("crews") },
  handler: async (ctx, args) => {
    const now = Date.now();
    const locations = await ctx.db
      .query("presence")
      .withIndex("by_crew", (q) => q.eq("crewId", args.crewId))
      .collect();
    return locations.filter((location) => location.expiresAt > now);
  },
});

export const updatePresence = mutation({
  args: {
    crewId: v.id("crews"),
    memberId: v.id("crewMembers"),
    zoneId: v.string(),
    mapX: v.number(),
    mapY: v.number(),
    heading: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_member", (q) => q.eq("memberId", args.memberId))
      .unique();
    const updatedAt = Date.now();
    const value = { ...args, updatedAt, expiresAt: updatedAt + 15 * 60 * 1000 };
    if (existing) {
      await ctx.db.patch(existing._id, value);
      return existing._id;
    }
    return ctx.db.insert("presence", value);
  },
});

export const createRallyPoint = mutation({
  args: {
    crewId: v.id("crews"),
    createdBy: v.id("crewMembers"),
    label: v.string(),
    mapX: v.number(),
    mapY: v.number(),
    meetAt: v.number(),
  },
  handler: async (ctx, args) =>
    ctx.db.insert("rallyPoints", {
      ...args,
      expiresAt: args.meetAt + 60 * 60 * 1000,
    }),
});
