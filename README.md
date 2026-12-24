# Portfolio site

The code behind the portfolio site `adrien-guillemot.fr`. The content lives in a self-hosted CMS.
The site pulls it in when it's built and goes out as plain static pages, so once live it doesn't
need the CMS: only the contact form and file links (like the CV) still reach it.

One repo, three npm workspaces:

- **`apps/web`**: the site
- **`apps/cms`**: the CMS, which also takes the contact form's messages and sends its emails
- **`packages/shared`**: what both apps have to agree on (the languages, the contact form's rules,
  slugs...)

## Stack

- **Astro 7** builds the site, with no UI framework on top: Astro components, plain CSS (design
  tokens, cascade layers, custom media queries) and a bit of TypeScript. Fonts from Fontsource,
  code highlighting from Shiki.
- **Payload 3** is the CMS, on **Next.js 16** with **Postgres 18**. Emails go out through
  Nodemailer, laid out with React Email.
- **TypeScript** all the way through, on **Node 24**.
- **Vitest** and **Playwright** test it, **Biome** and **Prettier** keep it tidy.
- **Docker Compose** runs each environment (production, staging, dev) on the server, and
  **GitHub Actions** checks every change, then builds the images and deploys them.

## Install

Needs Node 24 (24.22.3 or later; `.nvmrc` has the version the Docker images run), npm and Docker.
From the root:

```sh
npm install
```

That installs both apps and the shared package, and points Git at `.githooks/`, whose hook checks
commit messages.

## Setup

For a fresh clone or a new machine.

### 1. The database and the inbox

```sh
docker compose -f compose.dev.yaml up -d
```

Postgres on port 5442 (not 5432, so it stays clear of other Postgres servers) and Mailpit, which
catches every email the CMS sends: http://localhost:8025.

### 2. The CMS

```sh
cp apps/cms/.env.example apps/cms/.env
```

`PAYLOAD_SECRET` needs a long random value; the rest of the file already fits this setup:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Then `npm run dev:cms`, and create the account at http://localhost:3000/admin on the first visit.
The CMS starts with the site's own texts. Sample projects and posts come from a second terminal:

```sh
npm run seed -w @portfolio/cms
```

### 3. The site

```sh
cp apps/web/.env.example apps/web/.env
npm run dev:web
```

At http://localhost:4321, reloading on save. It reads everything from the CMS, so the CMS has to
be running (the defaults in `apps/web/.env` point at it).

### 4. Live Preview (optional)

1. One more random value, 32 characters or more (the same command works), as `PREVIEW_SECRET` in
   `apps/cms/.env`, and the same value in `apps/web/.env` (uncomment `PREVIEW_SECRET` there).
2. Restart the CMS.
3. `npm run dev:preview`, at http://localhost:4322/preview/.

### 5. Astro's telemetry

Astro's dev server sends anonymous usage data until it's turned off, once per computer:

```sh
npx astro telemetry disable
```

The CMS and the Docker images have theirs off already.

## The other docs

- **[HANDBOOK.md](HANDBOOK.md)**: how the pieces fit together, the everyday commands, checks and
  tests, how the site and the CMS work, branches and commits.
- **[deploy/README.md](deploy/README.md)**: getting it onto the server, releases and rollbacks.
