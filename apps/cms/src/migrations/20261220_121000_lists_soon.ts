import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ui_locales" ADD COLUMN "lists_projects_soon" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "lists_projects_soon_text" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "lists_posts_soon" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "lists_posts_soon_text" varchar;
  -- Rows that exist get the starting text (editable in the admin), so the columns can be required
  UPDATE "ui_locales" SET
    "lists_projects_soon" = CASE WHEN "_locale" = 'fr' THEN 'Les projets arrivent bientôt.' ELSE 'Projects are on their way.' END,
    "lists_projects_soon_text" = CASE WHEN "_locale" = 'fr' THEN 'Je documente les premiers : comment ils ont été faits, et pourquoi.' ELSE 'I’m documenting the first ones: how they were made, and why.' END,
    "lists_posts_soon" = CASE WHEN "_locale" = 'fr' THEN 'Les articles arrivent bientôt.' ELSE 'Posts are on their way.' END,
    "lists_posts_soon_text" = CASE WHEN "_locale" = 'fr' THEN 'J’écris les premiers : suivez le flux RSS pour les lire dès leur sortie.' ELSE 'I’m writing the first ones: follow the RSS feed to read them as soon as they’re out.' END;
  ALTER TABLE "ui_locales" ALTER COLUMN "lists_projects_soon" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "lists_projects_soon_text" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "lists_posts_soon" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "lists_posts_soon_text" SET NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ui_locales" DROP COLUMN "lists_projects_soon";
  ALTER TABLE "ui_locales" DROP COLUMN "lists_projects_soon_text";
  ALTER TABLE "ui_locales" DROP COLUMN "lists_posts_soon";
  ALTER TABLE "ui_locales" DROP COLUMN "lists_posts_soon_text";`)
}
