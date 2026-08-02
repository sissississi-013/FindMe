import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  crews: defineTable({
    name: v.string(),
    inviteCode: v.string(),
    expiresAt: v.number(),
  }).index("by_invite_code", ["inviteCode"]),

  crewMembers: defineTable({
    crewId: v.id("crews"),
    deviceId: v.string(),
    displayName: v.string(),
    color: v.string(),
    sharing: v.boolean(),
  })
    .index("by_crew", ["crewId"])
    .index("by_device", ["deviceId"]),

  presence: defineTable({
    crewId: v.id("crews"),
    memberId: v.id("crewMembers"),
    zoneId: v.string(),
    mapX: v.number(),
    mapY: v.number(),
    heading: v.optional(v.number()),
    updatedAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_crew", ["crewId"])
    .index("by_member", ["memberId"]),

  rallyPoints: defineTable({
    crewId: v.id("crews"),
    createdBy: v.id("crewMembers"),
    label: v.string(),
    mapX: v.number(),
    mapY: v.number(),
    meetAt: v.number(),
    expiresAt: v.number(),
  }).index("by_crew", ["crewId"]),

  setCheckins: defineTable({
    memberId: v.id("crewMembers"),
    jambaseArtistId: v.string(),
    performanceId: v.string(),
    checkedInAt: v.number(),
  }).index("by_member", ["memberId"]),
});
