CREATE TABLE `projects` (
	`space` text NOT NULL,
	`id` text NOT NULL,
	`updated_at` integer NOT NULL,
	`synced_at` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`space`, `id`)
);
