CREATE TABLE "user_gemini_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"encrypted_key" text,
	"key_id" text,
	"personal" boolean DEFAULT false NOT NULL,
	"prompt_seen" boolean DEFAULT false NOT NULL,
	"verification_start" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_gemini_settings" ADD CONSTRAINT "user_gemini_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;