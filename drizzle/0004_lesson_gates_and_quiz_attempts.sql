ALTER TABLE `module_progress` ADD COLUMN `seconds_spent` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TABLE `lesson_progress` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`module_id` text NOT NULL,
	`lesson_index` integer NOT NULL,
	`dwell_seconds` integer DEFAULT 0 NOT NULL,
	`scrolled_to_bottom` integer DEFAULT 0 NOT NULL,
	`check_passed` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `quiz_attempt_tokens` (
	`token` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`quiz_id` text NOT NULL,
	`question_order` text NOT NULL,
	`option_orders` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
