import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ADD COLUMN "live_delay_match" numeric;
  ALTER TABLE "settings" ADD COLUMN "live_delay_time" varchar;
  ALTER TABLE "settings" ADD COLUMN "live_delay_message" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" DROP COLUMN "live_delay_match";
  ALTER TABLE "settings" DROP COLUMN "live_delay_time";
  ALTER TABLE "settings" DROP COLUMN "live_delay_message";`)
}
