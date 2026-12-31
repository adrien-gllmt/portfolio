# Handbook

Everything the [README](README.md) leaves out: how the pieces fit together, where things live, how
the site and the CMS work, and how branches and commits go. Getting it all onto the
server has its own file, [deploy/README.md](deploy/README.md).

- [The big picture](#the-big-picture)
- [Everyday commands](#everyday-commands)
- [Where things live](#where-things-live)
- [Checks and tests](#checks-and-tests)
- [The site](#the-site)
- [The CMS](#the-cms)
- [Across both apps](#across-both-apps): [the contact form](#the-contact-form),
  [Live Preview](#live-preview), [languages](#languages), [redirects](#redirects)
- [Branches and commits](#branches-and-commits)
- [Deploying, in short](#deploying-in-short)
- [Still to do](#still-to-do)

## The big picture

Three npm workspaces:

- **The site** (`apps/web`) is built with Astro as static pages. At build time it pulls the text
  and pictures out of the CMS and copies them into the build, so the published pages show without
  the CMS. Once it's live, only the contact form and file links (like the CV) still reach the CMS.
- **The CMS** (`apps/cms`) is Payload on Next.js, with Postgres, self-hosted: the admin and the
  content API, and it takes the contact form's messages and sends its emails.
- **The shared package** (`packages/shared`) is what both apps have to agree on: the languages, the
  pages' addresses, the contact form's rules, slugs, the preview's signed links and the pictures'
  widths. It's plain TypeScript, and both apps read it straight from source.

The site also has a second mode. Run in preview mode, the same code becomes a server that renders
each page on request, drafts included: that's what the CMS's Live Preview shows
([more on that below](#live-preview)).

```mermaid
flowchart LR
  subgraph environment ["Each environment: Docker containers"]
    web["web-blue, web-green: the pages"]
    cms["cms: Payload"]
    preview["preview: the pages on request"] -->|"drafts"| cms
    cms --> postgres[("Postgres")]
  end
  visitors(["Visitors"]) -->|"the pages"| web
  visitors -->|"the contact form, files"| cms
  editor(["Editor"]) -->|"the admin"| cms
  editor -->|"/preview/"| preview
  actions(["GitHub Actions"]) -.->|"builds the pages from the content"| cms
```

Visitors only get the pages, the contact form and the files the pages link to; the admin and the
preview are private. Each environment (production, staging, dev) runs these apps as Docker
containers on the server, which its own repo sets up (`infra`). How they get there is in
[deploy/README.md](deploy/README.md).

## Everyday commands

From the root:

| Command | What it does |
| --- | --- |
| `npm run dev:web` | runs the site at http://localhost:4321, reloading on save |
| `npm run dev:cms` | runs the CMS, with the admin at http://localhost:3000/admin |
| `npm run dev:preview` | runs the preview server at http://localhost:4322/preview/ (for Live Preview) |
| `npm run check` | runs the quick checks: lint, formatting, types, unit tests ([more](#the-quick-checks)) |
| `npm test` | runs the unit tests alone |
| `npm run format` | formats everything, and fixes what the linter can fix by itself |
| `npm run e2e:up`, then `npm run e2e` | starts the whole stack in Docker, then tests it in a browser ([more](#the-whole-stack)) |
| `npm run build:web` | builds the site into `apps/web/dist/` (the CMS has to be running) |
| `npm run build:cms` | builds the CMS (`next build`) |

The CMS has a few more of its own. Run them as `npm run <script> -w @portfolio/cms`:

| Script | What it does |
| --- | --- |
| `seed` | adds sample projects and posts where there are none ([more](#first-content-and-samples)) |
| `migrate:create -- <what-changed>` | writes a migration after a schema change ([more](#changing-the-schema)) |
| `generate:types` | rewrites `src/payload-types.ts` from the schema; the site builds against it |
| `generate:importmap` | rewrites the admin's import map, after adding a custom admin component |
| `remake-image-sizes` | makes every picture's sizes again, in one go. Rarely needed: the CMS does it by itself as it starts when the list of sizes changed ([more](#picture-sizes)) |

## Where things live

### The site: `apps/web`

```
src/
  pages/                routes, per language (English under /en/): /, /projects/,
                        /projects/[slug]/, /blog/, /blog/[slug]/, the 404 page, rss.xml; and just
                        once: sitemap.xml, robots.txt, manifest.webmanifest
  layouts/              BaseLayout (the head, the theme before first paint, header, main, footer)
  components/
    layout/             SiteHeader (nav, phone menu), SiteFooter, Band, Container, PageIntro,
                        NotFound (the 404 page), Scrollbar
    ui/                 Button, ArrowLink, Tag, Icon, Logo, Picture, Img, SectionHead, SteadyText,
                        LangMenu, ThemeToggle, FilterChips, FilterList, Pager, EmptyState
    form/               Field
    cards/              ProjectCard, PostCard, PostRow
    content/            Timeline, SkillTree, WriteUp (a project's or post's chapters and contents),
                        Story, RichText (+ Inline, Note, Figure, CodeBlock, RingList), Toc, Viewer
                        (the pictures above the page)
    deco/               the background shapes: BigMark, Big404 (the 404 page's), Orbit, Arcs,
                        DotGrid, Rail, ListDeco
    home/               Home's sections
  styles/
    breakpoints.css     the named breakpoints (@custom-media), the only place widths are written
    tokens/             design tokens: palette, theme (Night and Day roles), type, layout and motion
    base/               reset, global rules (links, focus, page transitions), type classes,
                        utilities
    components/         deco.css: rules the background shapes share
    index.css           the cascade: @layer reset, tokens, base, utilities
  scripts/              what runs in the browser: the menu, popovers, the theme, filterable lists,
                        the contact form, the scrollbar, the picture viewer, what plays once in
                        view
    inline/             the few scripts written straight into a page (the theme before first paint,
                        the language, page switches, the back link, the statistics...), hashed
                        into its CSP
  cms/                  reads the CMS at build time: the client, an adapter per content type, rich
                        text helpers
  i18n/                 the site's languages (the list itself is in packages/shared)
  lib/                  the logo's paths, the big 404's outlines, icons, formatting, highlighting,
                        where list shapes go, pictures (their files, how wide they show, the image
                        service) and share pictures, the picture viewer's addresses and zooms, safe
                        web addresses, XML escaping, the CSP hashes of inline code, and the tokens
                        CSS can't reach (theme.ts: the page colours; media.ts: the breakpoints)
  middleware.ts         preview mode only: the session the CMS's link starts
scripts/                generators (the icons, the big 404's outlines) and a Docker build helper
astro.config.mjs        the build: languages, fonts, the Content Security Policy, preview mode
fonts.mjs               where the fonts' files come from (the @fontsource packages)
redirects.mjs           the CMS's redirects, written for nginx as a build ends (dist-nginx/)
Dockerfile              two targets: site (nginx serving the static pages) and preview (Node)
nginx.conf              the site's own nginx: caching, headers, redirects, the 404 page per language
```

### The CMS: `apps/cms`

```
src/
  payload.config.ts     collections, globals, database, email, plugins, endpoints
  collections/          Projects, Posts, Experience, Technologies, Topics, Media, Messages, Users
  globals/              Home, Pages, Site, UI (the interface text), Emails
  blocks/, fields/      the rich text's blocks (note, figure, code); shared fields (rich text, SEO,
                        slug, web address)
  access/               who may read and write what
  endpoints/            the contact form, the health check
  emails/               the emails' layout (React Email)
  uploads/              a 404 for files nobody uploaded; the pictures' sizes made again when their
                        list changes
  migrations/           the database's migrations, applied as the CMS starts on the server
  firstContent/         what a new CMS starts with: the site's own texts, and the portfolio's own
                        project with its pictures
  seed/                 sample projects and posts, for development and the browser tests
  app/(payload)/        the admin and the API, set up the way Payload's Next.js template does it
  payload-types.ts      the types generated from the schema (generate:types), which the site uses
  env.ts, firstAdmin.ts, mail.ts, preview.ts, rebuild.ts, redirects.ts
                        numbers from the environment, the first account, mail, Live Preview's links,
                        rebuilds on publish, the Redirects list and what renaming a page adds to it
Dockerfile              the CMS's image: a Node server
```

### Everything else

```
packages/shared/        what both apps read: languages.ts, paths.ts (the pages' addresses, the
                        redirects' codes), contact.ts (the form's fields and rules), slug.ts,
                        preview-token.ts (the preview's signed links and session), pictures.ts
                        (the pictures' widths)
compose.yaml            the stack each environment runs: Postgres, the CMS, the site twice, the
                        preview server
compose.staging.yaml, compose.production.yaml
                        each environment's names and images
compose.dev.yaml        local development: Postgres and Mailpit
.env.server.example     every setting that stack reads on the server
deploy/                 the deploy script the server runs, and the deployment guide
e2e/                    the whole stack on one computer, and its browser tests: stack.ts (starts it
                        the way a deploy does), content.ts (what it adds to the sample content),
                        settings.ts (its addresses and throwaway secrets), tests/
.github/                the workflows (checks, deploys, the vulnerability report), Dependabot, the
                        pull request template
scripts/, .githooks/    the commit message check, and the hook that runs it
```

The unit tests sit in a `tests/` folder in each part: the site, the CMS, the shared package and
`scripts/`.

## Checks and tests

### The quick checks

`npm run check` takes about a minute and needs nothing else running:

- **Lint and formatting** come from Biome (`biome.jsonc`), except for the layout of the `.astro`
  files, which Prettier takes care of: Biome lints them fine, but still loses the indentation in
  places. Each rule that's off says why, next to it. The CMS keeps Payload's own style, without
  semicolons.
- **Types**: `astro check` for the site, `tsc` for everything else.
- **Unit tests** (Vitest) are for the rules that can break without showing: what the contact form
  takes, links and redirects, the preview's signed links, rebuilds, chapters, and what `nginx.conf`
  has to repeat from the code.

### The whole stack

The browser tests (Playwright) run on the real thing: the Docker images, started by the deploy's
own script, with the sample content in the CMS. Docker has to be running, and nothing else.

```sh
npm run e2e:up     # builds the images and deploys them on this computer: a few minutes
npm run e2e        # the browser tests, as often as needed: less than a minute
npm run e2e:down   # stops it all and deletes its data
```

- **What they go through**, on a computer's screen and on a phone's: every page and every link, the
  menu, the filters, the theme and the language, the contact form down to its email, the 404 page,
  redirects, pictures and their viewer, drafts and their preview, the statistics, the scrolling
  animations, and accessibility (axe, in both themes). Any error the browser reports fails the test
  too, like a script blocked by the CSP.
- **`e2e:up` deploys twice**: first on an empty CMS, like a new server's, to check that the site
  goes online with its first content alone, then with the sample content.
- **It's a stack of its own**, named `portfolio-e2e`, with its database, ports and secrets
  (`e2e/settings.ts`), so development can keep running next to it. It runs as production does, the
  one that search engines may index.
- **After a change** to the code or the content, `e2e:up` starts over from an empty database. What
  the tests need on top of the sample content is added by `e2e/content.ts`, through the CMS's API.
- **Just some of them**: `npm run e2e -- contact` for one file, `npm run e2e -- --ui` to watch.
- **The contact form's limit counts here too**: on a sixth run within 15 minutes, the CMS turns the
  message down. `e2e:up` resets it.
- **The browser** is Edge on Windows, which is already there, and Playwright's own Chromium on
  GitHub.

### On GitHub

| When | What runs |
| --- | --- |
| A pull request, and every push to it | all of the above, plus the commit messages, and whether the CMS's migrations, types and import map match its schema (`checks.yml`); the title and the description, which become a commit's message (`pull-request.yml`) |
| A merge into `main` or a release branch | the same checks, on the commit that came out of it |
| A version tag | the deploy, once that commit has passed ([deploy/README.md](deploy/README.md#how-a-deploy-works)) |
| Every Monday | the checks again on `main`, as what surrounds the code moves by itself, and a report of the packages' known vulnerabilities, which blocks nothing (`vulnerabilities.yml`) |

When a browser test fails, the run's page keeps its report for a week (`browser-tests`), with a
recording of the test. Unzipped, it opens with `npx playwright show-report <folder>`.

## The site

### Where the content comes from

- `src/cms/` reads Payload's REST API at build time, one request per document type and language,
  and turns the documents into what the components take (`getProjects(lang)`, `getHome(lang)`,
  `getUi(lang)`...).
- Every string comes from the CMS: the content, Home's text, the page intros, even the interface
  text.
- Rich text goes through `RichText.astro`: paragraphs, H3s, bulleted and numbered lists (nested
  too), quotes, the design's blocks (note, figure, code), and links to a web address or to a project
  or post, opening in the same tab. That's everything the CMS's editors offer anyway
  (`apps/cms/src/fields/richText.ts`). In a write-up, each H2 starts a new chapter (`chapters()`).
- Each page is written once, in `src/pages/[...locale]/`, and built for every language. The language
  menu leads to the same page in the other language.

### Pictures

- **Nothing gets resized when a page is requested.** The CMS makes an upload's sizes, the build
  makes the site's own pictures (imports from `src/assets`, in the same widths), and the preview
  shows files as they are.
- **The browser picks the file.** `Img.astro` lists every width in `srcset`, and `sizes` says how
  wide the picture shows (`shows` in `lib/pictures.ts`, worked out from the layout's tokens). A lazy
  picture also says `auto`, which browsers that know it swap for the room it really gets.
- **A picture placed somewhere new** needs how wide it shows there (`shows`, `lib/pictures.ts`).
- **In a write-up**, a figure shows the whole picture in its own shape, with no frame and nothing
  behind it (`whole` on `Picture`), so a transparent one takes the page's colour. Covers and cards
  still crop theirs.
- **The files**: the build copies the ones the pages use into `/_astro/`, as they are
  (`lib/image-service.ts`), named after the picture's last change, so a picture that's been made
  again actually reaches visitors. The preview uses the CMS's own files, and link previews use the
  CMS's 1200 × 630 crop.
- **Alt text**: a decorative picture gets an empty `alt`, and an alt shown in French on an English
  page says so (`lang`).

### The picture viewer

A click on a picture in a write-up opens it above the page. That's `Viewer.astro`, a single
`<dialog>` after the chapters, with the page's pictures in the order of the text.

- **Which pictures**: the ones with **Opens in the viewer** ticked on their figure in the CMS, as it
  is on a new figure. An unticked one stays in the text and the viewer skips it. A page without a
  ticked picture gets no viewer, and none of its script.
- **How big**: a picture opens at its own size when it fits, otherwise as large as the screen
  allows, and never wider than 1600 px. The zoom goes up to three times its own size. The original
  file only loads when the widest size is no longer enough.
- **Each picture has an address**, like `#image-2-file-name`, and that's the link it shares: the
  page opens with the viewer on that picture. The file's name finds a picture that has moved in the
  text, and the number stands in when the name has changed, or differs in the other language. The
  browser's Back button closes the viewer.
- **The download is the original**, copied into the build with the other sizes. It keeps what the
  camera wrote in it, which can include where a photo was taken. The other sizes keep none of it.
- **The name shown is the file's.** A long one fades out just before its extension, and slides to
  show its end under the mouse. Screen readers get the picture's alt text instead.
- **In a low, narrow window**, like a browser zoomed to 400 %, all the buttons but the arrows share
  one row at the top, and the picture gets the rest.
- **The scripts**: `viewer.ts` opens and closes it and follows the address, `viewer-stage.ts` holds
  the picture (loading, zoom, fingers), and `viewer-controls.ts` everything around it. Without
  JavaScript, the picture is a link to its own file.

### Search engines and link previews

`BaseLayout` writes the canonical address, the `hreflang` links, the Open Graph tags and `noindex`,
and `sitemap.xml` and `robots.txt` get built too. They all use `SITE_URL` as the public address. SEO
fields are read in the page's own language only, never falling back to French.

### Statistics

Umami counts the visits. It runs on the server, set up by the `infra` repo; the pages load its
script and report to it through the site's own address, `/stats/`.

- **The setting** is `STATISTICS_ID`, the site's number in Umami (in the `infra` repo too, under the
  site's `statistics`). Without one, as in development and in staging, the pages load nothing. The
  preview never does.
- **What's reported**: the pages opened, how fast they were, the errors the browser met, a message
  sent (`contact-form.ts`), and clicks on whatever has a `data-umami-event`: the CV, a project's
  site and code, the links in a text and the footer's. The attribute's text is the name Umami shows.
- **What isn't** (`scripts/inline/statistics.js`): anything after a page's path, as the filters and
  the picture viewer change it; which page of another site a visitor comes from, only the site;
  browsers that say Do Not Track.
- **The pages don't mention it**: there's no cookie, the server cuts the end off visitors' addresses
  before Umami gets them, and the number it gives them changes every day.
- **No page waits for it**: its script is `async`. Should Umami hang, the site works as usual.
- **To leave a browser out**, one's own for instance: `localStorage.setItem('umami.disabled', 1)` in
  its console, once, on the site.
- **In the browser tests**, a stand-in answers for Umami's script (`e2e/test.ts`).

### Styling

- **Breakpoints**: use the names from `apps/web/src/styles/breakpoints.css`, never raw widths.
  That's `@media (--tablet-up) { … }` in CSS and `matchMedia(media('tablet-up'))` in scripts
  (`lib/media.ts`). Phone is under 600px, tablet 600–1023px, desktop 1024px and up. Two extras do
  one job each: `--hero-beside` (700px) only moves the intros' big logo, and `--not-found-beside`
  (900px) only moves the 404 page's big 404.
- **Tokens**: components use tokens (`var(--space-4)`, `var(--color-text-secondary)`…), never hex
  values or one-off sizes. The few pixel values left in components are drawing geometry: offsets
  that line strokes and dots up. Where CSS can't reach (the browser bar's colour, the manifest), the
  values come from the palette (`lib/theme.ts`). Fluid tokens use `cqi`, with `<body>` as the size
  container.
- **Colour**: one marigold per theme. Anything marigold uses the `--color-accent-*` roles.
- **Hovered and pressed**: on something that stays on the page, a hover look goes in
  `@media (--fine-pointer)`, as it would stay stuck after a finger's tap. Under a finger
  (`@media (--touch)`), buttons, chips and icons take `--color-accent-pressed` in their own shape,
  and links and cards the marigold line they show on hover. The browser's own flash is turned off
  in `global.css`.
- **Fonts**: Atkinson Hyperlegible Next and Mono, served with the site through Astro's Fonts API
  (`fonts` in `astro.config.mjs`, with the files from the @fontsource packages: `fonts.mjs`). A face
  only loads when a page uses it, the fallbacks are adjusted to its metrics, and only the regular
  Latin face is preloaded.

### Components

- **Page intros**: every page opens with `PageIntro`, the title and lead over the big logo
  (`BigMark`, with `placement="landing"` on Home and `"intro"` everywhere else). A project or post
  adds a link back (`back`: to the page of the site the visitor came from, or its list by
  default) and its cover (`cover`), then `WriteUp` lays out its chapters.
- **Cards** are a single link, the title's, stretched over the whole card (`.card`, `.card-link` in
  `global.css`). A screen reader hears just the title, and the focus ring goes round the card.
- **A single project on Home** gets the large card (`large`): full width on a tablet, the picture
  beside the text on a computer. On a phone it's the regular card.
- **Customising a component**: components read custom properties, with a default where one makes
  sense (`var(--band-bg, …)`, `--pic-ratio`, `--w`, `--mark-w`…). Set them on the class passed in:
  with `scopedStyleStrategy: 'class'`, a parent's scoped styles reach the child it passes a class
  to.
- **Before the first project or post**: Home's projects block, the Projects page and the Blog page
  show an `EmptyState` (its texts are in the CMS, under Interface text → Lists and filters), and
  Home leaves its blog block out. The empty state's two dots go round once as it comes into view, in
  under 5 seconds (`--duration-orbit`), so it doesn't need a pause button.

### Motion

Only where it helps: page changes (cross-document view transitions), the menu, popovers, the other
theme spreading from its button, a project card's picture growing into its page's cover (and back
into the card on the way back), a picture growing out of its text into the viewer (and back), and
background shapes reacting to scroll. `prefers-reduced-motion` turns the movement off.

Two things play once instead, the first time they come into view: Home's contact circles, drawn like
the phone menu's, and the empty state's dots. They start as `data-play="off"`, and
`scripts/in-view.ts` turns that to `on`. Without JavaScript the circles are simply there.

The scrolling ones are plain CSS (`animation-timeline: view()`), for Chrome and Edge 115, Safari 26,
Firefox 159 and up. In an older browser the shapes are there, just still. `cssTarget` in
`astro.config.mjs` keeps them working once built: it names the oldest browsers the styles are
written for, and without it the minifier writes something every browser refuses.

Whatever fades or moves is a picture of its own for the browser to make and keep, and phones feel it
as the page scrolls. So an animation that plays once lets go at the end (`backwards`, not `both`),
and on phones a whole branch of the skills comes in as one instead of line by line.

The outlined logo behind the skills is a picture of its own on purpose there (`will-change`). With
six stroked outlines or more around the screen, Chrome on Android changes the way it smooths edges
and redraws the whole page in one go, which shows as a slowdown just before the skills. The logo
has six by itself, so it's kept apart from the page.

### Accessibility

The bar is WCAG 2.2 AA. In practice:

- targets are 44px, or 24px for a control inside a line of text, like a field's tip button
  (`--target-min`), and for the scrollbar's arrows and thumb;
- text at twice its size still fits in the page, whichever way it grows: its letters alone (a phone's
  text size, in the browsers built into apps), the base size (a computer's browser setting) or the
  whole page (the browser's zoom);
- focus is always visible, and there's a skip link, landmarks and labelled regions;
- filter chips use `aria-pressed`, and counts are announced live;
- the page behind the open menu goes inert, once the menu has finished opening;
- the picture viewer works from the keyboard (arrows, `+`, `-`, `0`, Escape), says what each picture
  shows and how far it's zoomed, and gives the focus back to the picture in the text;
- form fields have real labels;
- background shapes are `aria-hidden` and hidden in forced-colours mode.

### Content Security Policy

Every published page carries a CSP in its head (`security.csp` in `astro.config.mjs`): scripts and
stylesheets from the site only, the CMS reachable by the contact form alone, and style attributes
allowed (the background shapes take their places from them). Astro hashes what it inlines.

A script written straight into a page goes in `src/scripts/inline/`, gets its data through
`data-` attributes, and is added with `inlineScript()` (`lib/csp.ts`), which adds its hash.

A page's head can't set `frame-ancestors`, so the site's own nginx adds it (`apps/web/nginx.conf`).
The preview, rendered on request, has no CSP besides its `frame-ancestors` header (`middleware.ts`).

### The logo, the icons and the big 404

- **The logo** is drawn path for path from `apps/web/src/lib/ag-logo.svg`. Never merge or edit
  its paths.
- **The icons**: `public/favicon.svg` is the logo as exported, and its colour follows the light or
  dark scheme. The other icons are made from it by `node scripts/icons.mjs` in `apps/web`, to run
  again whenever the SVG changes. None of them has a background, and they're all in Day's marigold,
  which reads on light and dark alike. Home screens add a background of their own: black on iOS,
  white on Android. A maskable icon has to bring its own, so the manifest doesn't list one.
- **The big 404**: the 404 page's digits and the word "error" are the font's own outlines
  (`lib/big-404-outlines.ts`), with the zero minus its slash. After a font update, run
  `node scripts/big-404.mjs` in `apps/web`.

## The CMS

### Content and translations

Content is written per language, French first, then English, and an empty translation falls back to
French. The list of languages lives in `packages/shared/src/languages.ts` (see
[Languages](#languages)).

The About text has a second, shorter version for phones, right below it (**Site → Home → About**).
It's optional, and doesn't fall back to French: without it, phones show the full text of their own
language.

### Changing the schema

The schema lives in `src/collections` and `src/globals`. How a change reaches the database depends
on the environment:

- **In development**, Payload pushes schema changes straight to the database. When a change could
  lose data (a renamed field, a new required field on a table that has rows), it asks in the
  terminal running the CMS, so `npm run dev:cms` has to run in an interactive terminal.
- **Staging and production never push.** The CMS applies the migrations in `src/migrations` as it
  starts. So after changing the schema, create a migration and commit it:

  ```sh
  npm run migrate:create -w @portfolio/cms -- <what-changed>
  ```

- **A new required field on a table that has rows** needs a hand edit, as the generated
  `ADD COLUMN … NOT NULL` fails there: add the column without `NOT NULL`, fill it, then
  `SET NOT NULL` (`20261220_203121_review_fixes.ts` does exactly that).
- **Then update the types** with `npm run generate:types -w @portfolio/cms`. The site builds against
  `src/payload-types.ts`.

### First content and samples

- **The site's own texts** (the interface, Home, the pages, the experience, the skills, the emails)
  are in `src/firstContent/`, in French and English. A CMS that starts on an empty database writes
  them all at once, in development too. From then on they're edited in the admin, and the CMS never
  writes them again. A text changed there reaches the CMSs already in use through a migration, which
  only touches it where it's still the old one (`20261222_230958_texts_review.ts`): what was edited
  in the admin stays.
- **The portfolio's own project** comes with them (`project.ts`, its pictures in `pictures/`), so a
  new site has something to show. A CMS already in use doesn't get it.
- **Sample projects and posts** come from `npm run seed -w @portfolio/cms`, for development and the
  browser tests. The script also fills the texts that are still empty in a language, for example
  after adding interface strings. It never overwrites anything, so it's safe to run again.

### Media

Uploads are stored on disk in `MEDIA_DIR` (`apps/cms/media/` by default, a volume in Docker). Each
picture has its alt text per language, or is marked **Decorative** (no text, so screen readers skip
it). A missing translation shows the French one, marked as French text.

Whether a picture opens in the site's viewer is up to each figure, in the text it's placed in
([The picture viewer](#the-picture-viewer)).

### Picture sizes

They're made once, on upload (`imageSizes` in `src/collections/Media.ts`):

- WebP at 64, 160, 480, 800, 1200 and 1600 px wide, none wider than the picture itself, plus
  `full`, its own width up to 2400;
- a 1200 × 630 JPEG cropped around the focal point, for link previews (none for a smaller picture).

An SVG keeps its one file. Moving the focal point in the admin makes the sizes again. The site uses
the same widths (`packages/shared/src/pictures.ts`).

When the list changes, the CMS makes the pictures already uploaded again as it starts, in the
background, from the files as they were uploaded. `MEDIA_DIR/.image-sizes` notes which list they
were made for (`src/uploads/remakeImageSizes.ts`). A new or renamed size also needs a migration and
new types. Files of a size taken off the list stay on the disk, and the CMS's log names them.

### Email

Mail goes out over SMTP (`SMTP_*` in `.env`, port 465 unless set otherwise; `MAIL_FROM_ADDRESS`
is required with it, see `src/mail.ts`). With no SMTP set, contact messages are only kept (marked
"no mail server set"), and Payload's own emails just show up in the console, recipient and subject
only. In development, Mailpit catches them all at http://localhost:8025.

### Rebuilds on publish

Publishing, unpublishing or deleting anything the site shows asks for a rebuild, a minute after the
last change (`REBUILD_DELAY`, in seconds). That's a POST to `REBUILD_WEBHOOK_URL`
(`src/rebuild.ts`), and GitHub's API then runs the deploy workflow, content only, from the tag of
the version that's running (`REBUILD_WEBHOOK_REF`). Drafts and autosaves don't trigger anything.

### SEO fields

Home, the Projects and Blog pages, projects and posts all have an SEO tab: title, description, share
picture, and hiding the page from search engines. It's all optional: the site falls back to the
page's own text, then to the Site's description and share picture.

### Web addresses

Links entered in the admin (a project's links, the social links) only take `https://` and
`http://`. The site checks them again and leaves anything else out.

### Dependencies to keep an eye on

The root `package.json` overrides two packages, as the versions asked for fall inside high-severity
advisories:

- **`dompurify`**: `monaco-editor` 0.58.0 (the admin's code editor) pins it at 3.4.17, and 3.4.18
  and earlier are affected. The override can go once Monaco asks for 3.5.1 or later.
- **`happy-dom`**: `@lexical/headless` 0.50.0 (the rich text editor, on the server's side) asks for
  version 20, and 21.0.3 and earlier are affected. The override can go once it asks for 21.0.4 or
  later.

## Across both apps

### The contact form

The form on Home posts to the CMS at `/api/contact` (`apps/cms/src/endpoints/contact.ts`). What
happens to a message:

- **It's kept, then emailed.** Every message lands in **Inbox → Messages**, then goes by email to
  the address in **Site → Contact messages go to** (only signed-in users can read that one), with
  Reply-To set to the sender. No address there? Then messages are just kept. Once a message is kept,
  the sender is told it was sent, whatever happens to the emails.
- **The emails' texts** are in **Inbox → Emails**. A confirmation to the sender can be turned on
  there, but it's off by default, since every email counts towards the mail host's daily limit
  (`MAIL_DAILY_LIMIT`). Leave it off until the form has spam protection: otherwise anyone could make
  the site email any address, with their own text copied in. The emails' layout is React Email, in
  `apps/cms/src/emails/`.
- **Spam is dropped quietly**: there's a hidden field, and when the site's script sends the form,
  anything sent less than 3 seconds after the page opened gets dropped (a plain form post has no
  timer). On top of that, each sender (an IPv4 address or an IPv6 /64) can send 5 messages per 15
  minutes. The counts are kept in memory, per CMS process.
- **Both sides check the fields** with the same rules (`packages/shared/src/contact.ts`): what's
  required, the lengths (name 200, subject 150, message 5,000 characters) and the address's format.
  Their messages are in Interface text → Forms, where `{max}` stands for the limit, written the way
  the page's language writes numbers.
- **With JavaScript**, the site checks the fields first and sends the form in the background.
  **Without it**, it's a plain form post, and the CMS sends the visitor back to the notice saying
  how it went, on the page in the form's language. It only ever sends them back to `SITE_URL`.
- **The address it posts to** is `CMS_PUBLIC_URL`, which defaults to `CMS_URL`. Set it when the
  build reaches the CMS at an address visitors can't. CORS keeps other sites' scripts out, but a
  plain form post (or any client that isn't a browser) still gets through, so it's the traps and the
  limit that actually stop spam.

### Live Preview

Projects, posts, Home and Pages get a **Live Preview** pane in the admin: the page as it'll look,
drafts included, reloaded on every save (autosaves too).

- **Where it comes from**: the site's preview server, which is the same site in preview mode
  (`npm run dev:preview`, at http://localhost:4322/preview/ in development; the `preview` image on
  the server). It renders each page on request and reads drafts from the CMS.
- **The secret**: both apps share `PREVIEW_SECRET` (32 characters or more), and the CMS also needs
  `PREVIEW_URL`. Without the secret there's no preview pane, and the preview server turns everything
  away.
- **Who gets in**: the pane opens a link signed with the secret, valid for about 10 minutes, which
  starts an 8-hour session (a cookie). Anyone else gets a 401. Preview pages are never cached or
  indexed, and only the CMS may frame them.
- **Why it all sits under `/preview/`**: the session cookie is `SameSite=Lax`, so the CMS and the
  preview server have to share a site. In development they do (`localhost`, whatever the port). On
  the server, the preview answers under `/preview/` on the CMS's own domain name. In preview mode
  the site is built under `/preview/` (`base` in `astro.config.mjs`), so its links, files and cookie
  stay there.

### Languages

French is the default (at `/`) and English lives under `/en/`. Both apps read the list in
`packages/shared/src/languages.ts`. To add a language:

1. Add a line there: its code, its own name and its regional form
   (`{ code: 'de', name: 'Deutsch', region: 'de-DE' }`).
2. Translate the site's own texts in `apps/cms/src/firstContent/texts.ts`: the types ask for the new
   language there.
3. Restart the CMS. In development, every translated field now has that language, and the empty
   ones show the French text. Languages are part of the database's schema, though, so staging and
   production need a migration: create it
   (`npm run migrate:create -w @portfolio/cms -- <language>`) and commit it.
4. Add the language to the 404 map in `apps/web/nginx.conf`, so its missing pages get its own 404
   (a unit test fails until it's there).
5. Translate in the admin (the language menu at the top of each document), then rebuild the site.

Dates, month names and language names come from the browser's `Intl` in each language, so there's
nothing to translate there. Visitors arriving from elsewhere get the first of their browser's
languages that the site has, and a language picked in the menu is remembered.

### Redirects

When an address changes, the old one can lead to the new one with a real redirect: visitors land in
the right place, and search engines move the page's ranking along. They're all in the admin, under
**Site → Redirects**.

- **Renaming adds them.** Publish a project or post under a new slug and its old addresses,
  one per language (`/projects/old-name/`, `/en/projects/old-name/`), get a 308 to the page. They
  point at the page itself, not at an address, so they follow it through later renames, with no
  chains. Only what visitors have seen counts: drafts and autosaves add nothing. Publishing a page
  at an address that had a redirect frees it, and deleting a page takes its redirects along.
- **Or add one by hand**: from an old address, written from the site's root (`/old-page`; a full
  address pasted in keeps just its path), to a project or a post (in the old address's language),
  to an address on the site (`/blog/`, `/#contact`) or to one anywhere (`https://…`). Moved for
  good is 301 or 308, moved for a while is 302 or 307. New ones are 308.
- **How they reach visitors**: a saved redirect asks for a rebuild, like anything published. The
  build reads the list (`apps/web/redirects.mjs`) and writes it for nginx as two maps,
  `dist-nginx/redirects.conf`, which the site's image puts next to `nginx.conf`. So the answer is a
  real 301 to 308 from nginx, before any page is looked up, and costs nothing per request.
- **What nginx gets**: both `/old` and `/old/`, and the visitor's query string comes along
  (`/old?ref=card` goes to `/new/?ref=card`), unless the target has its own. The build leaves out,
  with a warning in its log, a redirect from an address where a page lives (the page wins), one to
  a page that isn't published or an address the site doesn't have, and one nginx couldn't match.
- **In development**, nothing redirects: `npm run dev` and the preview don't go through nginx. To
  try them, build the site and serve `dist` with the site's nginx: the image, or
  `nginxinc/nginx-unprivileged` with `nginx.conf` and `dist-nginx/redirects.conf` mounted where the
  Dockerfile copies them.
- **Another code**, 303 say, goes in three places: `redirectCodes` in
  `packages/shared/src/paths.ts`, a migration (the codes are a list in the database), and a line in
  `apps/web/nginx.conf`, since nginx's `return` needs its code written out (a unit test fails until
  it's there).

## Branches and commits

- **One `feature/` branch per piece of work**, cut from `main`: `feature/contact-captcha`. `fix/`
  and `hotfix/` branches belong to releases: cut from a release branch, back into it
  ([deploy/README.md](deploy/README.md#branches-and-releases)).
- **Commits follow Conventional Commits**: `type(scope): what the commit does`, then why, when
  that isn't obvious.
  - **Types**: `feat`, `fix`, `docs`, `test`, `refactor` (no change in behaviour), `perf`, `style`
    (formatting only), `build` (packages, the build, dependencies), `ci`, `chore` (anything
    else), `revert`.
  - **Scopes**: `web`, `cms`, `shared`, `deploy`, `deps`, `ci`; for `docs`, the document
    (`docs(readme): …`). No scope when a commit spans the whole repo.
  - **The first line**: 72 characters at most, in English, imperative, lower case first, no full
    stop.
  - **A breaking change** (one the content has to follow, say) gets a `!` after the scope and a
    `BREAKING CHANGE:` footer saying what to do.
- **Messages get checked** by the `commit-msg` hook in `.githooks/` (`npm install` points Git
  there), which runs `scripts/check-commit-message.mjs` and says what's wrong. GitHub runs it again
  on every pull request.
- **Every merge goes through a pull request**, one piece of work each. Its title is written like a
  commit's first line: squashed, the pull request leaves its title and its description as the
  commit's message. The description says what changes, how it was checked and what wasn't
  (`.github/pull_request_template.md`).
- **`main` only takes squashed `feature/` branches**: one commit each, which builds and passes
  `npm run check`. The only merge commits are release branches coming back once they're in
  production; the hook lets their message through.
- **Releases** are branches cut from `main`, `release/1.2`, and pushing their tags deploys them:
  [deploy/README.md](deploy/README.md#branches-and-releases).

## Deploying, in short

Three environments run on the server, each from its own Git reference: dev runs `main`, staging a
release candidate (`v1.2.0-rc.1`) and production a release (`v1.2.0`). Pushing one of those tags
deploys it: GitHub Actions builds the images and rolls them out, with no downtime for the site. Dev
isn't deployed automatically yet. Setting it up, releasing and rolling back are all in
[deploy/README.md](deploy/README.md).

The server itself is set up by its own repo, `infra`, whose README covers it. What the site needs
from the server (an account per environment, a deploy gate, ports, nginx's routes) is listed in
[deploy/README.md](deploy/README.md#what-the-site-needs-from-the-server).

The moving parts:

- **Images**: `apps/cms/Dockerfile` builds the CMS as a Node server that reads its settings when it
  starts. `apps/web/Dockerfile` has two targets: `site` (the pages, built from the CMS's content and
  served by nginx) and `preview` (the Node server behind Live Preview). Both build from the repo's
  root, in GitHub Actions, which pushes them to its registry for the server to pull
  (`IMAGE_PREFIX`, `IMAGE_TAG`). The Compose files can also build them where they run (`build`).
  The CMS's image holds no settings, so staging's goes to production unchanged; the site's and the
  preview's hold their environment's addresses. None of them sends telemetry
  (`ASTRO_TELEMETRY_DISABLED`, `NEXT_TELEMETRY_DISABLED`, and `telemetry: false` in Payload's
  config).
- **Compose files**: `compose.yaml` holds the stack, and `compose.staging.yaml` and
  `compose.production.yaml` name it and its images (staging's pages also ask search engines to stay
  away: `NOINDEX`). Postgres runs one exact version everywhere (`postgres:18.7-alpine`), so updating
  it is a choice, never a side effect of a deploy. The containers run read-only, without Linux
  privileges, within memory and process limits.
- **Settings** are kept in GitHub, one environment each, and each deploy sends them to the
  environment's `.env` on the server, which adds its own (the ports). `.env.server.example` lists
  them all.
- **Missing pages** get the 404 page in their language (`NotFound.astro`, its text in Pages → Page
  not found). A new language adds a line to the map in `apps/web/nginx.conf`.
- **Redirects** are part of the site's image: the build writes them from the CMS's list, so a
  content rebuild brings them in ([Redirects](#redirects)).
- **The health check**: `GET /api/health` on the CMS answers 200 when it reaches its database, 503
  when it can't.

## Still to do

- Deploying dev from the workflow
  ([deploy/README.md, Not ready yet](deploy/README.md#not-ready-yet)).
