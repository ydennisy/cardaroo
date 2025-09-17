CREATE TABLE `stripe_webhook_events` (
        `id` text PRIMARY KEY NOT NULL,
        `type` text NOT NULL,
        `created_at` integer NOT NULL,
        `raw_payload` text
);
--> statement-breakpoint
CREATE TABLE `prodigi_webhook_events` (
        `id` text PRIMARY KEY NOT NULL,
        `type` text NOT NULL,
        `created_at` integer NOT NULL,
        `raw_payload` text
);
