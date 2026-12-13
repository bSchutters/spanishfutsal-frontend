import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN "permissions_matches_fields_own_goals" boolean DEFAULT true;
  ALTER TABLE "users" ADD COLUMN "permissions_matches_fields_forfait" boolean DEFAULT true;
  ALTER TABLE "matches" ADD COLUMN "own_goals" numeric DEFAULT 0;
  ALTER TABLE "matches" ADD COLUMN "forfait" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" DROP COLUMN "permissions_matches_fields_own_goals";
  ALTER TABLE "users" DROP COLUMN "permissions_matches_fields_forfait";
  ALTER TABLE "matches" DROP COLUMN "own_goals";
  ALTER TABLE "matches" DROP COLUMN "forfait";`)
}
