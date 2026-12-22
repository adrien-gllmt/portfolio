import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_locales" ADD COLUMN "not_found_back_link" varchar;
  -- Rows that exist get the starting text (editable in the admin), so the column can be required
  UPDATE "pages_locales" SET
    "not_found_back_link" = CASE WHEN "_locale" = 'fr' THEN 'Page précédente' ELSE 'Previous page' END;
  ALTER TABLE "pages_locales" ALTER COLUMN "not_found_back_link" SET NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_locales" DROP COLUMN "not_found_back_link";`)
}
