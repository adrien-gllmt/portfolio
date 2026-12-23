import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { doc, p } from '../firstContent/lexical'

const texts = {
  fr: doc(
    p(
      'Développeur polyvalent diplômé d’un BUT MMI, je me suis découvert pendant mes études une volonté de livrer des interfaces soignées et accessibles.',
    ),
    p(
      'Ma première expérience m’a appris à faire des compromis entre exigence et délai, ce qui a largement formé ma vision du métier.',
    ),
    p(
      'Mon poste actuel me permet de continuer à apprendre et surtout de m’épanouir au sein d’une équipe très humaine. Plus encore, je fais ce qui me motive : un travail qui a du sens et des conséquences.',
    ),
    p(
      'Aujourd’hui, je m’aide régulièrement de Claude, notamment pour combler les quelques lacunes que je peux avoir. Si le métier a changé, ma vision, elle, est la même.',
    ),
    p('La productivité ne se fait pas au détriment de la qualité.'),
  ),
  en: doc(
    p(
      'I’m a versatile developer with a BUT MMI degree. It was during my studies that I found my drive to deliver careful, accessible interfaces.',
    ),
    p(
      'My first job taught me to balance high standards against deadlines, which did much to shape how I see the work.',
    ),
    p(
      'My current role lets me keep learning and, above all, thrive in a very human team. More than that, I do what drives me: work that has meaning and consequences.',
    ),
    p(
      'I now use Claude regularly, among other things to make up for the few gaps I may have. The job may have changed, but my view of it hasn’t.',
    ),
    p('Productivity doesn’t come at the expense of quality.'),
  ),
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [locale, text] of Object.entries(texts)) {
    const short = JSON.stringify(text)
    // Only where there is none yet
    await db.execute(sql`
     UPDATE "home_locales" SET "about_short" = ${short}::jsonb
      WHERE "_locale" = ${locale} AND "about_short" IS NULL;`)
    await db.execute(sql`
     UPDATE "_home_v_locales" SET "version_about_short" = ${short}::jsonb
      WHERE "_locale" = ${locale} AND "version_about_short" IS NULL
      AND "_parent_id" IN (SELECT "id" FROM "_home_v" WHERE "latest");`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [locale, text] of Object.entries(texts)) {
    const short = JSON.stringify(text)
    await db.execute(sql`
     UPDATE "home_locales" SET "about_short" = NULL
      WHERE "_locale" = ${locale} AND "about_short" = ${short}::jsonb;`)
    await db.execute(sql`
     UPDATE "_home_v_locales" SET "version_about_short" = NULL
      WHERE "_locale" = ${locale} AND "version_about_short" = ${short}::jsonb;`)
  }
}
