import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_messages_email_status" ADD VALUE 'no-mail-server' BEFORE 'limit';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "messages" ALTER COLUMN "email_status" SET DATA TYPE text;
  -- The old list has no such value: those messages' email outcome becomes unknown
  UPDATE "messages" SET "email_status" = NULL WHERE "email_status" = 'no-mail-server';
  DROP TYPE "public"."enum_messages_email_status";
  CREATE TYPE "public"."enum_messages_email_status" AS ENUM('sent', 'no-inbox', 'limit', 'failed');
  ALTER TABLE "messages" ALTER COLUMN "email_status" SET DATA TYPE "public"."enum_messages_email_status" USING "email_status"::"public"."enum_messages_email_status";`)
}
