# Deploying

How the site gets from this repo to the server, and how a release goes from `main` to production.
The server itself is the `infra` repo's job, and its README covers it: this file only lists what the
site needs from it ([What the site needs from the server](#what-the-site-needs-from-the-server)).

**Dev isn't deployed yet**: the workflow knows staging and production only ([Not ready yet](#not-ready-yet)).

## The environments

| | Production | Staging | Dev |
| --- | --- | --- | --- |
| The site | `adrien-guillemot.fr` (`www.` leads there) | `staging.portfolio.adrien-guillemot.fr` | `dev.portfolio.adrien-guillemot.fr` |
| Its CMS, with the Live Preview under `/preview/` | `cms.adrien-guillemot.fr` | `staging.cms.adrien-guillemot.fr` | `dev.cms.adrien-guillemot.fr` |
| Search engines | may index the site | told to leave it out | told to leave it out |
| What it runs | a release (`v1.2.0`, then its hotfixes: `v1.2.1`) | a release candidate (`v1.2.0-rc.1`) | `main` |
| Its account on the server | `portfolio-production` | `portfolio-staging` | `portfolio-dev` |
| Its GitHub environment | `production` | `staging` | `dev` (not yet) |

Each environment has its own database, uploads and settings: nothing done in one reaches another.

## How a deploy works

Pushing a version tag starts the deploy workflow (`.github/workflows/deploy.yml`) on GitHub: a
candidate (`v1.2.0-rc.1`) goes to staging, a release (`v1.2.0`) to production. Both only ever deploy
from a release branch: the workflow turns down a tag that isn't a version or isn't on its release
branch (`v1.2.x` on `release/1.2`), and anything started from elsewhere, `main` included, which the
GitHub environments refuse too. It then waits for the commit's checks
([handbook, On GitHub](../HANDBOOK.md#on-github)): unless they pass, nothing is deployed. Then:

1. **It joins the server's VPN** as the environment's own member, then speaks to the environment's
   deploy gate over SSH.
2. **It builds the images** and pushes them to GitHub's registry (GHCR), as private packages: the
   CMS once per commit, so production runs the image staging tested; the site and the preview
   server per environment, as they hold its addresses.
3. **It sends the settings**: the GitHub environment's variables and secrets, written to the
   environment's `.env` on the server, which adds its own (the ports nginx reaches the apps on).
   Then the Compose files and `deploy.sh`.
4. **It starts the CMS** (`deploy.sh <environment> cms`): Postgres, then the CMS, which applies new
   migrations as it starts. The CMS restarts for a few seconds when its image changes; the admin
   and the contact form wait.
5. **It builds the site** from the CMS's content, read through the VPN, and **rolls it out**
   (`deploy.sh <environment> site`): the site runs twice (`web-blue`, `web-green`) and the copies
   are replaced one at a time, so it never goes down. Then the preview server.
6. **It asks the site and the CMS for an answer**, at their real addresses: production's pages over
   the internet, the rest through the VPN.

Runs wait their turn, oldest first: one deploy at a time on the server, and no rebuild is dropped.

**Content rebuilds.** Publishing, unpublishing or deleting what the site shows asks for one, a
minute after the last change: the same workflow, site only, started from the version's tag and built
from the code that environment already runs. Drafts and autosaves don't. By hand: Actions → Deploy →
Run workflow, from the release branch, with **Content only**.

## What the site needs from the server

The `infra` repository provides all of this, for each environment; its README says how. Changing
any of it means changing both repositories together.

- **An account** of its own (`portfolio-production`, `portfolio-staging`, `portfolio-dev`) with its
  own Docker, where `dc` stands for `docker compose -f compose.yaml -f compose.<environment>.yaml`.
- **A deploy gate**, which the environment's VPN member reaches over SSH with its deploy key:
  - `ping`;
  - `settings`: the `.env` lines, on standard input;
  - `files`: a tar of `compose.yaml`, `compose.<environment>.yaml` and `deploy.sh`;
  - `get IMAGE_TAG`: the commit the environment runs;
  - `run cms` and `run site`: `deploy.sh <environment> cms` or `site`, followed by the registry and
    its user, with the registry's token on standard input.
- **Ports** that the server adds to the `.env`, and a deploy can't override: the apps listen on
  127.0.0.1, at `CMS_PORT`, `WEB_PORT` and `WEB_PORT_GREEN` (the site's two copies), and
  `PREVIEW_PORT`.
- **nginx, with HTTPS**, on the environment's two names ([The environments](#the-environments)):
  - the site's name: everything to the site's two copies, a request one of them refuses tried
    again on the other;
  - the CMS's name: `/api/contact` (the contact form, up to 32 KB) and `/api/media/file/` (the
    files the pages link to, read only) to the CMS for everyone, with rate limits, in production
    and in staging once it's opened; `/preview/` to the preview server, the path left as it is;
    the rest (the admin, the API) to the CMS, with uploads up to 25 MB;
  - the visitor's address in `X-Real-IP`, which the contact form's limit counts by.
- **Private**: the admin, the API and the preview answer VPN members only, as do dev and staging
  (until the server opens staging); the deploy's build reads the CMS through the VPN.
- **Out**: the containers may connect to ports 443 (the registry, GitHub's API for rebuilds), 465
  and 587 (mail) only: `SMTP_PORT` is 465 or 587.
- **Search engines**: every answer from dev, staging and the CMSs carries `X-Robots-Tag: noindex`,
  on top of the pages' own `noindex` (`NOINDEX`, in staging's build).

## Branches and releases

`main` takes the work, and dev runs it. There's no `develop` branch: a release's own branch and its
tags already say what's in staging and in production.

| Branch | Cut from | Goes back into | For |
| --- | --- | --- | --- |
| `feature/<subject>` | `main` | `main`, squashed | every piece of work |
| `release/<major>.<minor>`, like `release/1.2` | `main` | `main`, as a merge commit | a version, from the day it's ready for staging |
| `fix/<subject>` | the release branch | the release branch, squashed | what staging finds |
| `hotfix/<subject>` | the release branch | the release branch, squashed | what production finds |

- **Staging** gets each candidate, tagged on the release branch: `v1.2.0-rc.1`, then `-rc.2`, and
  so on.
- **Production** gets the release tag, `v1.2.0`, on the same branch. From then on, the branch takes
  only `hotfix/` branches, and each hotfix goes out tagged with the next version (`v1.2.1`). A
  candidate tag (`v1.2.1-rc.1`) tries one on staging first, when it's worth it.
- **Back into `main`**: once a version is in production, its release branch goes back into `main`
  as a merge commit, not squashed, so its fixes keep their own commits. It can go back again after a
  later hotfix. The next release is then cut from `main`.
- **Tags are the record**: pushing one deploys it, so they say what each environment got. Every
  version stays tagged, so any of them can be put back ([Rolling back](#rolling-back)).
- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) on every
  branch (handbook, [Branches and commits](../HANDBOOK.md#branches-and-commits)).
- **Versions** follow [Semantic Versioning](https://semver.org): a patch for fixes, a minor for
  something new, a major for a redesign or a change the content has to follow.

### Releasing, step by step

Every merge below goes through a pull request.

1. **`main` is ready**: what the release holds is merged, its checks passed, and dev looks right.
2. **Cut the release branch and tag its first candidate.** Pushing the tag deploys it to staging,
   right away, as the commit already passed its checks on `main`:

   ```sh
   git switch main && git pull --ff-only
   git switch -c release/1.2
   git tag -a v1.2.0-rc.1 -m "Portfolio 1.2.0, candidate 1"
   git push -u origin release/1.2 v1.2.0-rc.1
   ```

3. **Check staging**, as [After a deploy](#after-a-deploy) lists.
4. **Something to fix?** Cut a `fix/` branch from the release branch, squash it back in, then tag
   the next candidate. Its deploy waits for the checks the merge started:

   ```sh
   git switch release/1.2 && git pull --ff-only
   git switch -c fix/menu-focus
   # The fix, then a pull request into release/1.2, squashed
   git switch release/1.2 && git pull --ff-only
   git tag -a v1.2.0-rc.2 -m "Portfolio 1.2.0, candidate 2"
   git push origin v1.2.0-rc.2
   ```

5. **Release**: tag the commit staging approved, the last candidate's, and push the tag. It deploys
   to production:

   ```sh
   git tag -a v1.2.0 -m "Portfolio 1.2.0" "v1.2.0-rc.2^{commit}"
   git push origin v1.2.0
   ```

   `^{commit}` puts the new tag on the candidate's commit rather than on its tag. Production reuses
   the CMS image staging ran for that commit; the site and the preview server are built again, for
   production's addresses.
6. **Check production**, then bring the release back into `main`: a pull request from
   `release/1.2` into `main` (`chore: bring 1.2 back into main`), merged as a merge commit.

**What production finds** goes on a `hotfix/` branch from the release branch, squashed back in, then
out under the next version. After that, the release branch goes back into `main` again (step 6):

```sh
git switch release/1.2 && git pull --ff-only
git switch -c hotfix/contact-form
# The fix, then a pull request into release/1.2, squashed
git switch release/1.2 && git pull --ff-only
git tag -a v1.2.1 -m "Portfolio 1.2.1"
git push origin v1.2.1
```

### After a deploy

- The workflow's summary says it succeeded: the images started, and both addresses answer.
- The site: Home, a project, the blog, a missing address (its 404 page), in both languages. On
  staging and dev, each page's source holds `noindex`.
- Through the VPN: the CMS's admin (sign in, open a document and its Live Preview), and
  `/api/health` on the CMS, which answers 200 when it reaches its database.
- The contact form: a message sent from the site shows in Inbox → Messages, and its email arrives
  when the environment has a mail server.
- After a release that changes the pictures' sizes (`imageSizes`, `apps/cms/src/collections/Media.ts`),
  the CMS makes the pictures already uploaded again as it starts, in the background, then asks for a
  rebuild: `dc logs cms | grep 'image sizes'` shows where it is.

## Setting up an environment, once

### 1. The server

The environment must exist on the server, with its VPN member and its deploy key; step 7 of the
infra README says how to make their two key pairs. Their private halves are `VPN_KEY` and `SSH_KEY`
below, and the infra playbook prints `VPN_ENDPOINT`, `VPN_SERVER_KEY` and `SSH_KNOWN_HOSTS`.

### 2. GitHub

**The repository is public**, so everything below comes with GitHub Free. A private one would need
GitHub Pro for the environments, their secrets and the rules, and the deploy can't run without them.

**Settings → Environments**: create `staging` and `production`. Each holds the settings below; the
workflow sends them to the server on every deploy, so change them here, not on the server. Values
can't contain a single quote or a line break.

Variables:

| Name | Production | Staging | |
| --- | --- | --- | --- |
| `SITE_URL` | `https://adrien-guillemot.fr` | `https://staging.portfolio.adrien-guillemot.fr` | required |
| `CMS_PUBLIC_URL` | `https://cms.adrien-guillemot.fr` | `https://staging.cms.adrien-guillemot.fr` | required |
| `PREVIEW_PUBLIC_URL` | `https://cms.adrien-guillemot.fr/preview/` | `https://staging.cms.adrien-guillemot.fr/preview/` | for Live Preview, with `PREVIEW_SECRET`: where the admin's pane opens the preview |
| `SMTP_HOST`, `SMTP_PORT` | | | e.g. `smtp.migadu.com`, `465`; without a host, mail is only logged |
| `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | | | the address is required with `SMTP_HOST` |
| `MAIL_DAILY_LIMIT` | | | e.g. `15`, per environment: together under the mail host's daily limit |
| `REBUILD_DELAY` | | | seconds after the last publish, `60` if empty |

Secrets. Variables show in the workflow's logs, which anyone can read, so the way into the server
and the admin's address are in here too:

| Name | |
| --- | --- |
| `POSTGRES_PASSWORD` | letters and digits only: `openssl rand -hex 24` |
| `PAYLOAD_SECRET` | `openssl rand -hex 32`, different per environment |
| `PREVIEW_SECRET` | 32 characters or more, for Live Preview |
| `SMTP_USER`, `SMTP_PASS` | the sending mailbox |
| `REBUILD_WEBHOOK_TOKEN` | lets the CMS ask for rebuilds: a fine-grained token on this repository only, with **Actions: read and write** only (Metadata: read comes with it). Empty: no rebuilds on publish |
| `FIRST_ADMIN_EMAIL`, `FIRST_ADMIN_PASSWORD` | the first account ([The first deploy](#3-the-first-deploy)) |
| `VPN_KEY` | required: the private half of the environment's VPN key |
| `VPN_ADDRESS` | required: the environment's member in the infra repository's `vpn.peers`, `10.8.0.11` for production, `10.8.0.12` for staging |
| `VPN_ENDPOINT` | required: where the runner reaches the VPN, printed by the infra playbook |
| `VPN_SERVER_KEY` | required: the VPN's public key, printed by the infra playbook |
| `VPN_SERVER_ADDRESS` | the server inside the VPN; optional (`10.8.0.1`) |
| `SSH_KEY` | required: the private half of the environment's deploy key |
| `SSH_USER` | required: the environment's account, `portfolio-production` or `portfolio-staging` |
| `SSH_KNOWN_HOSTS` | required: the server's SSH key line, printed by the infra playbook, so nothing else can pass for the server |

A **required reviewer** on `production` makes each production deploy wait for approval; it
holds the content rebuilds the CMS asks for too.

The rebuild token reaches the repository's workflows and nothing else: whoever holds it (the CMS's
server) can run, re-run or cancel deploys of versions already tagged and delete their logs, but
can't change the code, the secrets or the environments. Each environment can have its own. Note
when it expires: rebuilds on publish stop with it.

The images are private packages on GHCR; the workflow signs the server in for each deploy and
out again.

**Settings → General → Pull Requests**: allow merge commits and squash merging, not rebase merging,
with **Pull request title and description** as the squashed commit's default message. `feature/`,
`fix/` and `hotfix/` branches are squashed; a merge commit is only for a release branch going back
into `main`.

**Settings → Rules → Rulesets**, one for the branches and one for the tags:

- **`main` and `release/*`** take changes through pull requests only, can't be force-pushed or
  deleted, and need three checks to pass: **Code**, **Whole stack**, and **Title and description**.
  The list offers them once they've run. Creating a release branch is the one push, so tick **Do not
  require status checks on creation**.
- **`v*` tags** are restricted to the repository's admins for creating, moving and deleting, since
  pushing one deploys it.

**Settings → Environments**: in each, limit **Deployment branches and tags** to the tags `v*`, where
deploys and content rebuilds start, and to the branches `release/*`, for runs by hand. Not `main`:
staging and production only deploy from release branches.

**Settings → Advanced Security**: turn on Dependabot alerts and Dependabot security updates, then
secret scanning with push protection, which refuses a push holding a key or a token it recognises.
Version updates need nothing more: `.github/dependabot.yml` sets them up ([Updates](#updates)).

**Settings → Actions → General**: under **Approval for running fork pull request workflows from
contributors**, require it for all external contributors, so nothing runs for a stranger's pull
request before it's been looked at.

### 3. The first deploy

1. **Push the version's tag** ([Releasing, step by step](#releasing-step-by-step)): a candidate's
   for staging, a release's for production. The CMS starts on an empty database and creates its
   tables.
2. **The first account** is created as the CMS starts, from `FIRST_ADMIN_EMAIL` and
   `FIRST_ADMIN_PASSWORD`, only while there is none. Until an account exists, the admin offers to
   create one to whoever arrives first (only VPN members reach it, but still): don't leave a new
   CMS without these set. Once signed in, remove the password secret.
3. **Content.** An empty CMS can't build the site, so the first deploy stops at the site step. Fill
   it, then run that deploy again (**Re-run failed jobs**, on its page):
   - by hand in the admin, or
   - from another database, e.g. development's: its content only (the migrations made the tables),
     leaving out accounts, admin preferences and messages, then its uploads. On the PC, with the
     VPN on (`server` is the server in the SSH config, infra README step 6):

     ```sh
     docker exec portfolio-dev-postgres-1 pg_dump -U payload -d payload --data-only --disable-triggers \
       -T 'payload_migrations*' -T 'users*' -T 'payload_preferences*' -T 'payload_locked_documents*' \
       -T 'messages*' > content.sql
     scp content.sql server:
     scp -r apps/cms/media server:media
     ```

     Then on the server (`ssh server`), hand them to the environment's account and load them as it
     (here staging):

     ```sh
     sudo install -m 600 -o portfolio-staging -g portfolio-staging content.sql ~portfolio-staging/
     sudo cp -r media ~portfolio-staging/ && sudo chown -R portfolio-staging: ~portfolio-staging/media
     rm -r content.sql media
     sudo -iu portfolio-staging
     dc exec -T postgres psql -v ON_ERROR_STOP=1 -U payload -d payload < content.sql
     tar -c -C media . | dc exec -T cms tar -x -C /data/media
     rm -r content.sql media
     ```

     The uploads go in through the CMS's own user, so it owns them (the containers have no
     privileges to change owners).

## Updates

Once a week, Dependabot opens pull requests for new versions of the actions, the npm packages and
the Docker images (`.github/dependabot.yml`), and all the checks run on each, browser tests
included. They are work like any other: merged into `main`, they reach dev, then the next release.
The actions are pinned to commits: update them through Dependabot's pull requests rather than by
hand. A few major versions are skipped, as something else decides when they can move: the file says
what, for each.

Known vulnerabilities in the packages are looked up every Monday
(`.github/workflows/vulnerabilities.yml`): a serious one fails the run, and GitHub sends an email.
GitHub stops the weekly runs after 60 days without a commit, and says so by email too.

## Rolling back

Deploy the version before by hand: Actions → Deploy → Run workflow, from the release branch,
environment `production`, version `v1.1.0`. It doesn't wait for any check, and its CMS image is
still in the registry, so only the site and its preview are built again.

The CMS's migrations only go forward. If the version being left applied one (a new file in
`apps/cms/src/migrations`), the older CMS may fail on the newer database, so put the database back
first. Before deploying a release that adds a migration, keep a copy, as the environment's account
([By hand on the server](#by-hand-on-the-server)):

```sh
dc exec -T postgres pg_dump -U payload -d payload -Fc > before-v1.2.0.dump
chmod 600 before-v1.2.0.dump
```

It holds the messages and the admin accounts: delete it once the new version has proved itself. To
put it back, before deploying the older release (whatever the CMS saved since the copy is lost):

```sh
dc stop cms
dc exec -T postgres pg_restore -U payload -d postgres --clean --if-exists --create < before-v1.2.0.dump
```

`--create` makes the database afresh from the copy, so nothing the newer version added stays behind.

If the CMS fails to start after a deploy, the workflow stops at "Start the CMS" and the CMS stays
down until it is fixed or rolled back; the site keeps serving the pages it has, but the admin, the
contact form and the preview wait.

## By hand on the server

Reach the environment's account as the infra README says (`ssh server`, then
`sudo -iu portfolio-staging`). There, `dc` is its `docker compose`: `dc ps`, `dc logs -f cms`,
`dc restart cms`. `sh deploy.sh <environment> site` brings the two copies of the site and the
preview up to the images already on the server, one at a time; a copy whose image hasn't changed
keeps running. To restart the site without a gap: `dc restart web-blue`, wait for `dc ps` to show
it healthy, then `dc restart web-green`.

## Not ready yet

**Dev**, which runs `main`, isn't deployed by the workflow yet: the workflow and `deploy.sh` know
only staging and production, both kept to release branches, and the server expects a
`compose.dev.yaml` that today holds local development's database and Mailpit, so one of them gets
renamed. Dev's build needs `NOINDEX` like staging's.
