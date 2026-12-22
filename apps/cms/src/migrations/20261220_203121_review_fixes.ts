import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "decorative" boolean DEFAULT false;
  ALTER TABLE "ui_locales" ADD COLUMN "write_ups_copy_failed" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "forms_name_too_long" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "forms_subject_too_long" varchar;
  -- Rows that exist get the starting text (editable in the admin), so the columns can be required
  UPDATE "ui_locales" SET
    "write_ups_copy_failed" = CASE WHEN "_locale" = 'fr' THEN 'Copie impossible' ELSE 'Couldn’t copy' END,
    "forms_name_too_long" = CASE WHEN "_locale" = 'fr' THEN 'Votre nom doit faire moins de {max} caractères.' ELSE 'Keep your name under {max} characters.' END,
    "forms_subject_too_long" = CASE WHEN "_locale" = 'fr' THEN 'Le sujet doit faire moins de {max} caractères.' ELSE 'Keep the subject under {max} characters.' END;
  ALTER TABLE "ui_locales" ALTER COLUMN "write_ups_copy_failed" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "forms_name_too_long" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "forms_subject_too_long" SET NOT NULL;
  -- The message's limit is filled in by the site too, where the text is still the starting one
  UPDATE "ui_locales" SET "forms_message_too_long" = CASE WHEN "_locale" = 'fr' THEN 'Votre message doit faire moins de {max} caractères.' ELSE 'Keep your message under {max} characters.' END
    WHERE "forms_message_too_long" IN ('Votre message doit faire moins de 5 000 caractères.', 'Keep your message under 5,000 characters.');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "ui_locales" SET "forms_message_too_long" = CASE WHEN "_locale" = 'fr' THEN 'Votre message doit faire moins de 5 000 caractères.' ELSE 'Keep your message under 5,000 characters.' END
    WHERE "forms_message_too_long" IN ('Votre message doit faire moins de {max} caractères.', 'Keep your message under {max} characters.');
  ALTER TABLE "media" DROP COLUMN "decorative";
  ALTER TABLE "ui_locales" DROP COLUMN "write_ups_copy_failed";
  ALTER TABLE "ui_locales" DROP COLUMN "forms_name_too_long";
  ALTER TABLE "ui_locales" DROP COLUMN "forms_subject_too_long";`)
}
