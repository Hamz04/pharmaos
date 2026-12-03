ALTER TABLE `users` ADD COLUMN `email_verified` integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE `videos` ADD COLUMN `is_sample` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TABLE `auth_codes` (
  `code` text NOT NULL,
  `user_id` integer NOT NULL REFERENCES users(id),
  `purpose` text NOT NULL,
  `expires_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`user_id`, `purpose`)
);
--> statement-breakpoint
CREATE TABLE `review_logs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` integer NOT NULL REFERENCES users(id),
  `module_id` text NOT NULL,
  `reviewed_at` integer NOT NULL
);
