import { MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Ferme l'acces direct aux tables par l'API publique de Supabase.
 *
 * Supabase ouvre par defaut le schema `public` aux roles `anon` et
 * `authenticated`, ceux de sa cle publique. Le site ne s'en sert pas : Payload
 * se connecte avec le role `postgres`, proprietaire des tables, que la securite
 * par ligne ne concerne pas. Aucune politique n'est donc ajoutee.
 *
 * Les droits par defaut sont retires aussi, pour que les tables creees par les
 * prochaines migrations naissent fermees.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  -- Plutot echouer que bloquer le site derriere une requete longue.
  SET LOCAL lock_timeout = '5s';

  DO $$
  DECLARE
    t record;
    r text;
  BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity LOOP
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    END LOOP;

    -- Ces roles n'existent que chez Supabase, pas sur une base locale.
    FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', r);
    END LOOP;
  END $$;`)
}

/** Rien a defaire : rouvrir les tables a tout Internet n'est jamais voulu. */
export async function down(): Promise<void> {}
