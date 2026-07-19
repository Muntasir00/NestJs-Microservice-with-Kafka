ALTER TABLE "events" RENAME COLUMN "organize_id" TO "organizer_id";--> statement-breakpoint
ALTER TABLE "events" DROP CONSTRAINT "events_organize_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_organizer_id_users_id_fk" FOREIGN KEY ("organizer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;