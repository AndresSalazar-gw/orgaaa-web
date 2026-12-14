CREATE TYPE "public"."ai_status" AS ENUM('pending', 'processing', 'done', 'no_action', 'failed', 'limited', 'off');--> statement-breakpoint
CREATE TYPE "public"."inbound_kind" AS ENUM('text', 'audio', 'image', 'other');--> statement-breakpoint
CREATE TABLE "ai_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"inbound_message_id" uuid,
	"kind" text NOT NULL,
	"model" text NOT NULL,
	"input_tokens" integer,
	"cached_input_tokens" integer,
	"output_tokens" integer,
	"audio_seconds" double precision,
	"cost_usd" numeric(12, 6) DEFAULT '0' NOT NULL,
	"ok" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inbound_messages" ADD COLUMN "kind" "inbound_kind" DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE "inbound_messages" ADD COLUMN "transcript" text;--> statement-breakpoint
ALTER TABLE "inbound_messages" ADD COLUMN "ai_status" "ai_status";--> statement-breakpoint
ALTER TABLE "inbound_messages" ADD COLUMN "ai_error" text;--> statement-breakpoint
ALTER TABLE "inbound_messages" ADD COLUMN "ai_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "inbound_message_id" uuid;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "ai_created" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "ai_confidence" double precision;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "needs_review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "review_missing" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "suggestion_closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_inbound_message_id_inbound_messages_id_fk" FOREIGN KEY ("inbound_message_id") REFERENCES "public"."inbound_messages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_usage_user_at_idx" ON "ai_usage" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_inbound_message_id_inbound_messages_id_fk" FOREIGN KEY ("inbound_message_id") REFERENCES "public"."inbound_messages"("id") ON DELETE set null ON UPDATE no action;