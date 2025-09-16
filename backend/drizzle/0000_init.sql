CREATE TABLE `cards` (
	`id` text PRIMARY KEY NOT NULL,
	`description` text NOT NULL,
	`occasion` text NOT NULL,
	`custom_occasion` text,
	`art_style` text NOT NULL,
	`custom_style` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ecards` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text NOT NULL,
	`sender_email` text NOT NULL,
	`recipient_email` text NOT NULL,
	`message` text NOT NULL,
	`sent_at` integer NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_ecards_card_id` ON `ecards` (`card_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`card_id` text NOT NULL,
	`shipping_method` text NOT NULL,
	`destination_country_code` text NOT NULL,
	`currency_code` text NOT NULL,
	`card_cost_cents` integer NOT NULL,
	`shipping_cost_cents` integer NOT NULL,
	`tax_cost_cents` integer NOT NULL,
	`total_cost_cents` integer NOT NULL,
	`stripe_session_id` text,
	`stripe_payment_intent_id` text,
	`buyer_email` text,
	`recipient_first_name` text,
	`recipient_last_name` text,
	`recipient_address_line1` text,
	`recipient_address_line2` text,
	`recipient_city` text,
	`recipient_state_or_county` text,
	`recipient_postal_code` text,
	`recipient_country_code` text,
	`prodigi_order_id` text,
	`prodigi_status` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_stripe_session_id_unique` ON `orders` (`stripe_session_id`);--> statement-breakpoint
CREATE INDEX `idx_orders_stripe_session` ON `orders` (`stripe_session_id`);--> statement-breakpoint
CREATE INDEX `idx_orders_card_id` ON `orders` (`card_id`);--> statement-breakpoint
CREATE TABLE `webhook_events` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`created_at` integer NOT NULL,
	`raw_payload` text
);
