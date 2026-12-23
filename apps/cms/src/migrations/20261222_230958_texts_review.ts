import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ui_locales" RENAME COLUMN "experience_now" TO "experience_since";
  UPDATE "ui_locales" SET "experience_since" = CASE WHEN "_locale" = 'fr' THEN 'depuis' ELSE 'since' END;
  -- Only where the text is still the starting one
  UPDATE "experience_items_locales" SET "text" = CASE WHEN "_locale" = 'fr' THEN 'Maintenance d’outils legacy' ELSE 'Maintaining legacy tools' END
    WHERE "text" IN ('Maintenance d’outils', 'Maintaining tools');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "experience_items_locales" SET "text" = CASE WHEN "_locale" = 'fr' THEN 'Maintenance d’outils' ELSE 'Maintaining tools' END
    WHERE "text" IN ('Maintenance d’outils legacy', 'Maintaining legacy tools');
  UPDATE "ui_locales" SET "experience_since" = CASE WHEN "_locale" = 'fr' THEN 'présent' ELSE 'now' END;
  ALTER TABLE "ui_locales" RENAME COLUMN "experience_since" TO "experience_now";`)
}
