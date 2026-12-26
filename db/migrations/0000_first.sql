CREATE TYPE "public"."amount_unit" AS ENUM('g', 'ml');--> statement-breakpoint
CREATE TYPE "public"."batch_status" AS ENUM('planned', 'going', 'finished', 'thrown_away');--> statement-breakpoint
CREATE TYPE "public"."certainty" AS ENUM('exact', 'rough', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."channel" AS ENUM('email');--> statement-breakpoint
CREATE TYPE "public"."culture_kind" AS ENUM('living', 'packet');--> statement-breakpoint
CREATE TYPE "public"."message_status" AS ENUM('sending', 'sent', 'refused', 'failed');--> statement-breakpoint
CREATE TYPE "public"."metric" AS ENUM('temperature', 'ph', 'weight');--> statement-breakpoint
CREATE TYPE "public"."percent_of" AS ENUM('ingredient', 'everything_else');--> statement-breakpoint
CREATE TYPE "public"."place" AS ENUM('ferment', 'air', 'room');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('owner', 'editor', 'viewer');--> statement-breakpoint
CREATE TYPE "public"."time_unit" AS ENUM('hours', 'days', 'weeks', 'months');--> statement-breakpoint
CREATE TABLE "batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kitchen_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"style" text NOT NULL,
	"name" text NOT NULL,
	"status" "batch_status" DEFAULT 'planned' NOT NULL,
	"start_at" timestamp with time zone,
	"have_by" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"expected_done_at" timestamp with time zone,
	"rating" smallint,
	"change_next_time" text,
	"made_again_from" uuid,
	"recipe_url" text,
	"recipe_text" text,
	CONSTRAINT "batches_one_per_submission" UNIQUE("kitchen_id","submission_id"),
	CONSTRAINT "batches_going_has_a_start" CHECK ("batches"."status" <> 'going' or "batches"."start_at" is not null),
	CONSTRAINT "batches_only_ended_ones_have_an_end" CHECK ("batches"."ended_at" is null or "batches"."status" in ('finished', 'thrown_away')),
	CONSTRAINT "batches_rating_is_1_to_5" CHECK ("batches"."rating" between 1 and 5),
	CONSTRAINT "batches_one_recipe" CHECK (num_nonnulls("batches"."recipe_url", "batches"."recipe_text") <= 1)
);
--> statement-breakpoint
CREATE TABLE "cultures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kitchen_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "culture_kind" NOT NULL,
	"best_before" date,
	CONSTRAINT "cultures_one_per_submission" UNIQUE("kitchen_id","submission_id"),
	CONSTRAINT "cultures_best_before_is_for_packets" CHECK ("cultures"."best_before" is null or "cultures"."kind" = 'packet')
);
--> statement-breakpoint
CREATE TABLE "email_choices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"step_id" uuid,
	"repeat_id" uuid,
	"batch_id" uuid,
	CONSTRAINT "email_choices_one_per_thing" UNIQUE NULLS NOT DISTINCT("user_id","step_id","repeat_id","batch_id"),
	CONSTRAINT "email_choices_one_thing" CHECK (num_nonnulls("email_choices"."step_id", "email_choices"."repeat_id", "email_choices"."batch_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "ingredients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"certainty" "certainty" NOT NULL,
	"amount" numeric,
	"unit" "amount_unit",
	"percentage" numeric,
	"percent_of" "percent_of",
	"percent_of_ingredient_id" uuid,
	"recipe_says" text,
	"culture_id" uuid,
	"source_batch_id" uuid,
	CONSTRAINT "ingredients_batch_and_id" UNIQUE("batch_id","id"),
	CONSTRAINT "ingredients_unknown_has_no_number" CHECK (num_nonnulls("ingredients"."amount", "ingredients"."percentage") = case when "ingredients"."certainty" = 'unknown' then 0 else 1 end),
	CONSTRAINT "ingredients_more_than_zero" CHECK (coalesce("ingredients"."amount", "ingredients"."percentage") > 0),
	CONSTRAINT "ingredients_amount_has_a_unit" CHECK (("ingredients"."amount" is null) = ("ingredients"."unit" is null)),
	CONSTRAINT "ingredients_percentage_says_of_what" CHECK (("ingredients"."percentage" is null) = ("ingredients"."percent_of" is null)),
	CONSTRAINT "ingredients_percent_of_names_one" CHECK (("ingredients"."percent_of" is not distinct from 'ingredient') = ("ingredients"."percent_of_ingredient_id" is not null)),
	CONSTRAINT "ingredients_not_percent_of_itself" CHECK ("ingredients"."percent_of_ingredient_id" <> "ingredients"."id"),
	CONSTRAINT "ingredients_not_made_from_itself" CHECK ("ingredients"."source_batch_id" <> "ingredients"."batch_id"),
	CONSTRAINT "ingredients_one_source" CHECK (num_nonnulls("ingredients"."culture_id", "ingredients"."source_batch_id") <= 1)
);
--> statement-breakpoint
CREATE TABLE "kitchen_members" (
	"kitchen_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "role" NOT NULL,
	CONSTRAINT "kitchen_members_kitchen_id_user_id_pk" PRIMARY KEY("kitchen_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "kitchens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"time_zone" text DEFAULT 'Europe/London' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_checks" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"last_ran_at" timestamp with time zone NOT NULL,
	CONSTRAINT "message_checks_only_one_row" CHECK ("message_checks"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"step_id" uuid,
	"repeat_id" uuid,
	"batch_id" uuid,
	"due_at" timestamp with time zone NOT NULL,
	"channel" "channel" NOT NULL,
	"status" "message_status" DEFAULT 'sending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"sent_at" timestamp with time zone,
	CONSTRAINT "messages_one_per_due_time" UNIQUE NULLS NOT DISTINCT("user_id","step_id","repeat_id","batch_id","due_at","channel"),
	CONSTRAINT "messages_one_thing" CHECK (num_nonnulls("messages"."step_id", "messages"."repeat_id", "messages"."batch_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"text" text,
	"happened_at" timestamp with time zone,
	"metric" "metric",
	"value" numeric,
	"certainty" "certainty",
	"place" "place",
	CONSTRAINT "notes_one_per_submission" UNIQUE("batch_id","submission_id"),
	CONSTRAINT "notes_measurement_is_whole" CHECK (num_nonnulls("notes"."metric", "notes"."value", "notes"."certainty") in (0, 3)),
	CONSTRAINT "notes_measurement_is_exact_or_rough" CHECK ("notes"."certainty" <> 'unknown'),
	CONSTRAINT "notes_place_is_for_temperatures" CHECK ("notes"."place" is null or "notes"."metric" is not distinct from 'temperature')
);
--> statement-breakpoint
CREATE TABLE "repeat_done" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"repeat_id" uuid NOT NULL,
	"done_at" timestamp with time zone NOT NULL,
	"done_by" uuid
);
--> statement-breakpoint
CREATE TABLE "repeats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"step_id" uuid,
	"culture_id" uuid,
	"name" text NOT NULL,
	"every" integer NOT NULL,
	"unit" time_unit NOT NULL,
	"day" smallint,
	"time" time,
	"next_due_at" timestamp with time zone,
	CONSTRAINT "repeats_one_parent" CHECK (num_nonnulls("repeats"."step_id", "repeats"."culture_id") = 1),
	CONSTRAINT "repeats_one_of_four_ways" CHECK (case "repeats"."unit"
        when 'hours' then "repeats"."every" > 0 and "repeats"."day" is null and "repeats"."time" is null
        when 'days' then "repeats"."every" = 1 and "repeats"."day" is null and "repeats"."time" is not null
        when 'weeks' then "repeats"."every" = 1 and "repeats"."day" is not null and "repeats"."day" between 1 and 7 and "repeats"."time" is not null
        when 'months' then "repeats"."every" = 1 and "repeats"."day" is not null and "repeats"."day" between 1 and 31 and "repeats"."time" is not null
      end)
);
--> statement-breakpoint
CREATE TABLE "steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"wait_amount" integer,
	"wait_unit" time_unit,
	"done_at" timestamp with time zone,
	"recipe_says" text,
	CONSTRAINT "steps_wait_is_whole" CHECK (("steps"."wait_amount" is null) = ("steps"."wait_unit" is null)),
	CONSTRAINT "steps_wait_is_more_than_zero" CHECK ("steps"."wait_amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_kitchen_id_kitchens_id_fk" FOREIGN KEY ("kitchen_id") REFERENCES "public"."kitchens"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_made_again_from_batches_id_fk" FOREIGN KEY ("made_again_from") REFERENCES "public"."batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cultures" ADD CONSTRAINT "cultures_kitchen_id_kitchens_id_fk" FOREIGN KEY ("kitchen_id") REFERENCES "public"."kitchens"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_choices" ADD CONSTRAINT "email_choices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_choices" ADD CONSTRAINT "email_choices_step_id_steps_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."steps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_choices" ADD CONSTRAINT "email_choices_repeat_id_repeats_id_fk" FOREIGN KEY ("repeat_id") REFERENCES "public"."repeats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_choices" ADD CONSTRAINT "email_choices_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_culture_id_cultures_id_fk" FOREIGN KEY ("culture_id") REFERENCES "public"."cultures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_source_batch_id_batches_id_fk" FOREIGN KEY ("source_batch_id") REFERENCES "public"."batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_percent_of_same_batch" FOREIGN KEY ("batch_id","percent_of_ingredient_id") REFERENCES "public"."ingredients"("batch_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kitchen_members" ADD CONSTRAINT "kitchen_members_kitchen_id_kitchens_id_fk" FOREIGN KEY ("kitchen_id") REFERENCES "public"."kitchens"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kitchen_members" ADD CONSTRAINT "kitchen_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_step_id_steps_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."steps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_repeat_id_repeats_id_fk" FOREIGN KEY ("repeat_id") REFERENCES "public"."repeats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repeat_done" ADD CONSTRAINT "repeat_done_repeat_id_repeats_id_fk" FOREIGN KEY ("repeat_id") REFERENCES "public"."repeats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repeat_done" ADD CONSTRAINT "repeat_done_done_by_users_id_fk" FOREIGN KEY ("done_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repeats" ADD CONSTRAINT "repeats_step_id_steps_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."steps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repeats" ADD CONSTRAINT "repeats_culture_id_cultures_id_fk" FOREIGN KEY ("culture_id") REFERENCES "public"."cultures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "steps" ADD CONSTRAINT "steps_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ingredients_batch" ON "ingredients" USING btree ("batch_id","position");--> statement-breakpoint
CREATE INDEX "ingredients_culture" ON "ingredients" USING btree ("culture_id");--> statement-breakpoint
CREATE INDEX "ingredients_source_batch" ON "ingredients" USING btree ("source_batch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ingredients_one_percent_of_everything_else" ON "ingredients" USING btree ("batch_id") WHERE "ingredients"."percent_of" = 'everything_else';--> statement-breakpoint
CREATE INDEX "notes_batch_and_time" ON "notes" USING btree ("batch_id","happened_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "repeat_done_repeat_and_time" ON "repeat_done" USING btree ("repeat_id","done_at");--> statement-breakpoint
CREATE INDEX "repeats_step" ON "repeats" USING btree ("step_id");--> statement-breakpoint
CREATE INDEX "repeats_culture" ON "repeats" USING btree ("culture_id");--> statement-breakpoint
CREATE INDEX "steps_batch" ON "steps" USING btree ("batch_id","position");