CREATE TYPE "public"."waitlist_perfil" AS ENUM('estudia', 'trabaja', 'ambos');--> statement-breakpoint
CREATE TABLE "waitlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"email" text NOT NULL,
	"whatsapp" text,
	"perfil" "waitlist_perfil" NOT NULL,
	"consentimiento_email" boolean DEFAULT false NOT NULL,
	"consentimiento_whatsapp" boolean DEFAULT false NOT NULL,
	"fuente" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_content" text,
	"utm_term" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "waitlist_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE INDEX "waitlist_orden_idx" ON "waitlist" USING btree ("created_at","id");