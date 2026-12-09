CREATE TABLE `activity` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`hc_id` text NOT NULL,
	`type` text NOT NULL,
	`day` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer NOT NULL,
	`kcal` integer,
	`hr_avg` integer,
	`hr_max` integer,
	`hr_samples` text DEFAULT '[]' NOT NULL,
	`distance_m` real,
	`steps` integer,
	`source` text,
	`workout_session_id` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workout_session_id`) REFERENCES `workout_session`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `activity_user_hc_idx` ON `activity` (`user_id`,`hc_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `activity_session_idx` ON `activity` (`workout_session_id`);--> statement-breakpoint
CREATE INDEX `activity_user_day_idx` ON `activity` (`user_id`,`day`);