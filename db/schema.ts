import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const remixes = sqliteTable(
  "remixes",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    title: text("title").notNull(),
    dayLabel: text("day_label").notNull(),
    primaryArtist: text("primary_artist").notNull(),
    clipIds: text("clip_ids").notNull(),
    videoUrl: text("video_url").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("remixes_owner_created_idx").on(table.ownerId, table.createdAt)],
);

export const feedPosts = sqliteTable(
  "feed_posts",
  {
    id: text("id").primaryKey(),
    remixId: text("remix_id").notNull().references(() => remixes.id),
    ownerId: text("owner_id").notNull(),
    channel: text("channel").notNull(),
    caption: text("caption").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("feed_posts_channel_created_idx").on(table.channel, table.createdAt),
    index("feed_posts_owner_created_idx").on(table.ownerId, table.createdAt),
  ],
);
