import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_locales" ADD COLUMN "not_found_title" varchar;
  ALTER TABLE "pages_locales" ADD COLUMN "not_found_lead" varchar;
  ALTER TABLE "pages_locales" ADD COLUMN "not_found_home_link" varchar;
  -- Rows that exist get the starting text (editable in the admin), so the columns can be required
  UPDATE "pages_locales" SET
    "not_found_title" = CASE WHEN "_locale" = 'fr' THEN 'Page introuvable' ELSE 'Page not found' END,
    "not_found_lead" = CASE WHEN "_locale" = 'fr'
      THEN 'Cette adresse ne mène nulle part : la page a peut-être changé de place, ou n’a jamais existé.'
      ELSE 'This address leads nowhere: the page may have moved, or never existed.' END,
    "not_found_home_link" = CASE WHEN "_locale" = 'fr' THEN 'Retour à l’accueil' ELSE 'Back to Home' END;
  ALTER TABLE "pages_locales" ALTER COLUMN "not_found_title" SET NOT NULL;
  ALTER TABLE "pages_locales" ALTER COLUMN "not_found_lead" SET NOT NULL;
  ALTER TABLE "pages_locales" ALTER COLUMN "not_found_home_link" SET NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_locales" DROP COLUMN "not_found_title";
  ALTER TABLE "pages_locales" DROP COLUMN "not_found_lead";
  ALTER TABLE "pages_locales" DROP COLUMN "not_found_home_link";`)
}
