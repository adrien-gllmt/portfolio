import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ui_locales" ADD COLUMN "viewer_pictures" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_picture" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_enlarge" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_prev_picture" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_next_picture" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_download" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_share_link" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_link_copied" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_zoom_in" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_zoom_out" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_zoom_fit" varchar;
  ALTER TABLE "ui_locales" ADD COLUMN "viewer_close_viewer" varchar;
  -- Rows that exist get the starting text (editable in the admin), so the columns can be required
  UPDATE "ui_locales" SET
    "viewer_pictures" = CASE WHEN "_locale" = 'fr' THEN 'Images' ELSE 'Pictures' END,
    "viewer_picture" = CASE WHEN "_locale" = 'fr' THEN 'Image' ELSE 'Picture' END,
    "viewer_enlarge" = CASE WHEN "_locale" = 'fr' THEN 'Agrandir' ELSE 'Enlarge' END,
    "viewer_prev_picture" = CASE WHEN "_locale" = 'fr' THEN 'Image précédente' ELSE 'Previous picture' END,
    "viewer_next_picture" = CASE WHEN "_locale" = 'fr' THEN 'Image suivante' ELSE 'Next picture' END,
    "viewer_download" = CASE WHEN "_locale" = 'fr' THEN 'Télécharger' ELSE 'Download' END,
    "viewer_share_link" = CASE WHEN "_locale" = 'fr' THEN 'Partager le lien' ELSE 'Share the link' END,
    "viewer_link_copied" = CASE WHEN "_locale" = 'fr' THEN 'Lien copié' ELSE 'Link copied' END,
    "viewer_zoom_in" = CASE WHEN "_locale" = 'fr' THEN 'Zoomer' ELSE 'Zoom in' END,
    "viewer_zoom_out" = CASE WHEN "_locale" = 'fr' THEN 'Dézoomer' ELSE 'Zoom out' END,
    "viewer_zoom_fit" = CASE WHEN "_locale" = 'fr' THEN 'Ajuster à l’écran' ELSE 'Fit to the screen' END,
    "viewer_close_viewer" = CASE WHEN "_locale" = 'fr' THEN 'Fermer' ELSE 'Close' END;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_pictures" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_picture" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_enlarge" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_prev_picture" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_next_picture" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_download" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_share_link" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_link_copied" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_zoom_in" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_zoom_out" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_zoom_fit" SET NOT NULL;
  ALTER TABLE "ui_locales" ALTER COLUMN "viewer_close_viewer" SET NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ui_locales" DROP COLUMN "viewer_pictures";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_picture";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_enlarge";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_prev_picture";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_next_picture";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_download";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_share_link";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_link_copied";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_zoom_in";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_zoom_out";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_zoom_fit";
  ALTER TABLE "ui_locales" DROP COLUMN "viewer_close_viewer";`)
}
