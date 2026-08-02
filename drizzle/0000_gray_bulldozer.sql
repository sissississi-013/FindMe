CREATE TABLE `feed_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`remix_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`channel` text NOT NULL,
	`caption` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`remix_id`) REFERENCES `remixes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `feed_posts_channel_created_idx` ON `feed_posts` (`channel`,`created_at`);--> statement-breakpoint
CREATE INDEX `feed_posts_owner_created_idx` ON `feed_posts` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `remixes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`title` text NOT NULL,
	`day_label` text NOT NULL,
	`primary_artist` text NOT NULL,
	`clip_ids` text NOT NULL,
	`video_url` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `remixes_owner_created_idx` ON `remixes` (`owner_id`,`created_at`);