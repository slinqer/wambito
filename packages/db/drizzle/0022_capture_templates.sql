CREATE TABLE "capture_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"package" text NOT NULL,
	"pattern" text NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"uses" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "capture_templates_kind" CHECK ("capture_templates"."kind" in ('expense', 'income', 'ignore')),
	CONSTRAINT "capture_templates_status" CHECK ("capture_templates"."status" in ('active', 'pulled'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "capture_templates_shape" ON "capture_templates" USING btree ("package","pattern","kind");