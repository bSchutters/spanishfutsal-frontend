import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_live_moments_genre" AS ENUM('but_pour', 'but_contre', 'mi_temps', 'reprise', 'fin');
  CREATE TABLE "live_parcours" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"match_id" integer NOT NULL,
  	"visiteur" varchar NOT NULL,
  	"durable" varchar,
  	"vu_le" timestamp(3) with time zone NOT NULL,
  	"ouvertures" jsonb,
  	"attente" numeric DEFAULT 0,
  	"pannes" numeric DEFAULT 0,
  	"retard" numeric,
  	"systeme" varchar,
  	"navigateur" varchar,
  	"connexion" varchar,
  	"ville" varchar,
  	"lien" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "live_moments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"match_id" integer NOT NULL,
  	"genre" "enum_live_moments_genre" NOT NULL,
  	"instant" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  -- Fermees a l'API publique de Supabase. Payload s'y connecte en proprietaire,
  -- que cette protection n'arrete pas.
  ALTER TABLE "live_parcours" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "live_moments" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "live_parcours_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "live_moments_id" integer;
  ALTER TABLE "live_parcours" ADD CONSTRAINT "live_parcours_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "live_moments" ADD CONSTRAINT "live_moments_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "live_parcours_match_idx" ON "live_parcours" USING btree ("match_id");
  CREATE INDEX "live_parcours_visiteur_idx" ON "live_parcours" USING btree ("visiteur");
  CREATE INDEX "live_parcours_durable_idx" ON "live_parcours" USING btree ("durable");
  CREATE INDEX "live_parcours_updated_at_idx" ON "live_parcours" USING btree ("updated_at");
  CREATE INDEX "live_parcours_created_at_idx" ON "live_parcours" USING btree ("created_at");
  CREATE INDEX "live_moments_match_idx" ON "live_moments" USING btree ("match_id");
  CREATE INDEX "live_moments_updated_at_idx" ON "live_moments" USING btree ("updated_at");
  CREATE INDEX "live_moments_created_at_idx" ON "live_moments" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_live_parcours_fk" FOREIGN KEY ("live_parcours_id") REFERENCES "public"."live_parcours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_live_moments_fk" FOREIGN KEY ("live_moments_id") REFERENCES "public"."live_moments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_live_parcours_id_idx" ON "payload_locked_documents_rels" USING btree ("live_parcours_id");
  CREATE INDEX "payload_locked_documents_rels_live_moments_id_idx" ON "payload_locked_documents_rels" USING btree ("live_moments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "live_parcours" CASCADE;
  DROP TABLE "live_moments" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_live_parcours_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_live_moments_fk";
  
  DROP INDEX "payload_locked_documents_rels_live_parcours_id_idx";
  DROP INDEX "payload_locked_documents_rels_live_moments_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "live_parcours_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "live_moments_id";
  DROP TYPE "public"."enum_live_moments_genre";`)
}
