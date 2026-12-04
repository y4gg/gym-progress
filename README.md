# Gym Progress

This is a gym progress tracker, build to suit my style of web apps. The focus in this project was definetily on mobile UI, because that is where this website shall be used the most.
No one is gonna bring a pc to the gym, but the website is still freindily to PC's to desgin splits in front of the big screen, which is again a preference of mine.

---

## AI usage disclaimer:

This project was started before I even knew about stardance, aswell with a goal that did not account for stardance, but better to ship than not to ship right? My original goal with this project was not just to design a gym tracker tailored to me, but also to expiriment with "vibe engeneering" - a term used to describe using AI alongside strict guidance to create producation ready apps, which diffres from vibe coding where you just let AI agents do whatever, as long as the goal is achived. I did not do that from the start tho, because the stack, frontend page layout & functionallity where implemented by me, which might not seems like much but the app has a full client side store & functions without account (no backend involved). The server tho, was almost exclusivily made with vibe engeneering, aswell as the mobile friendily redesign. The vibe engeneering was done in t3code, and I got the vibe engeneering idea from @t3.gg, according to him, the future will consist of engeneers who will be able to use AI correctily, and according to him, vibe engeneering is that way.

## Features:

0. Client side store
1. Exercise tracking grouped into workouts
2. Mobile friendily UI
3. Multi device sync
4. Weight incrase suggestions
5. Wight & Set logging
6. Offline workout tracking
7. Installable PWA and interactive desktop onboarding
8. Choose a muscle-group icon (arms, legs, chest, back, and more) for each workout and exercise

Workout icons appear on Home and in the workout menu, save offline, and sync
with your account. Exercise icons appear in workout lists and on the exercise
screen, and can be chosen when creating or editing an exercise. Database
migrations run automatically when the server starts; existing workouts and
exercises default to the dumbbell.

## Install and onboarding

Choose **Install Gym Ladder** from **Settings** in the menu. Supported browsers show a
native install prompt; iPhone and iPad users get Safari Home Screen instructions.
On desktop, Home guides new profiles through creating a workout and adding an
exercise. The tour highlights the controls on each screen and advances as you
use them. The installed mobile app opens a swipe-menu and offline tracking
tutorial. In either experience, you can skip onboarding or choose **Replay
onboarding** in Settings. Gym Ladder remembers each tour's completion per
profile on this device.

Run `bun run test:pwa` to check onboarding and installation behavior. For actual
installation and offline testing, use a production build over HTTPS or localhost.

## Offline use

Open the production app once while connected and allow the service worker to
finish installing. After that, you can reopen or refresh the app, create workouts
and exercises, log sets, and view history without a connection. Screens do not
need to have been visited first. Set logging also works without an account.

Workout screens open directly from the cached app, and navigation between them
stays on this device. Losing a connection does not make you wait for a network
request to time out, even if the browser still reports that it is online.

Workouts, logs, and pending sync changes stay in this browser's local storage.
Signed-in accounts resume syncing when the connection returns. Gym Ladder checks
for an existing Y4 Account session when you open the app online. Use the profile
menu in the sidebar or mobile menu to manage your Y4 Account or sign out of
Gym Ladder. Connection and sync status appear under **Settings → Data & sync**.

Offline support requires HTTPS or localhost and a browser with service worker
support. It runs in production builds only. Use `bun run build` and `bun run start`
to test it locally. The build generates `public/sw.js` with a versioned cache of
the offline app, JavaScript, CSS, and locally served fonts. Updates activate after
existing app tabs close. Clearing browser site data removes offline files and
locally saved workouts, so sync any changes first.

## Development checks

Install the locked dependencies with `bun install --frozen-lockfile`, then run:

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

`bun run test` discovers all test files and runs them in separate processes so
module mocks and browser globals cannot leak between suites. The production build
also generates the offline service worker. The Dockerfile shows which auth
values to supply as placeholders at build time.

See [the codebase review](docs/code-review.md) for the fixes, verification scope,
and remaining dependency advisories.

## How to deploy

0. Install bun
1. cd into project dir
2. Get enviroment variables
3. `bun i`
4. `bun run build`
5. `bun run start`

### Upgrading authentication from 1.6

Keep `better-auth` on the same version and install with `bun install --frozen-lockfile`.
The upgrade to 1.7.25 uses the existing user, session, and account tables; it requires no additional
database migration for this app. The temporary `account.issuer` requirement in
1.7.0–1.7.2 was removed in 1.7.3. See the
[version-specific upgrade guide](https://github.com/better-auth/better-auth/blob/v1.7.25/docs/content/docs/guides/1-7-upgrade-guide.mdx).

Before deploying against existing data, check for ambiguous account identities:

```sql
SELECT provider_id, account_id, count(*)
FROM account
GROUP BY provider_id, account_id
HAVING count(*) > 1;
```

If this returns rows, resolve the duplicate identities while preserving each
user's data before upgrading; Better Auth rejects ambiguous account lookups.
Keep `BETTER_AUTH_URL` set to the public HTTPS origin behind Dokploy or another
reverse proxy. Configure the Y4 Account client secret and registered callback URL
in `Y4_OIDC_CLIENT_SECRET` and `Y4_OIDC_CALLBACK_URL`. After deployment, verify
Y4 Account sign-in, callback error handling, session persistence, sync, and logout.

### Dokploy

Select **Dockerfile** as the build type, set the Dockerfile path to `Dockerfile`
and the Docker context path to `.`. Leave the build stage unset to use the final
runtime stage, and set your domain's container port to **3000**.

In Dokploy's Environment tab, configure the runtime variables listed in
`.env.example`. Set `BETTER_AUTH_URL` to your public HTTPS URL and
`BETTER_AUTH_SECRET` to a random secret of at least 32 characters. Use a PostgreSQL
connection URL reachable from the container for `DATABASE_URL`. Set
`Y4_OIDC_CLIENT_ID` and `Y4_OIDC_CLIENT_SECRET` to the Y4 Account client
credentials and configure the registered callback URL.

`bun run start` and the Docker image use a shared startup script that applies
pending committed database migrations, then launches the server with the Bun
runtime. Set `DATABASE_URL` to a PostgreSQL user with schema migration permissions.
Startup stops if migrations fail; concurrent server instances serialize their
migrations using a database advisory lock. Builds do not connect to the database.
For development, run `bun scripts/migrate.mjs` before `bun run dev`. The Docker
image includes the migration CLI and SQL files alongside the standalone server.

To build and run the same image locally:

```sh
docker build -t gym-progress .
docker run --rm -p 3000:3000 --env-file .env gym-progress
```

The image installs dependencies using the Bun lockfile and runs migrations and
the Next.js standalone server on Bun as a non-root user. Local `.env` files are
excluded from the build context, so no production credentials are needed to build
the image. The build uses placeholders to initialize auth during compilation.
Set the real auth credentials at runtime. Building also requires network access
to download the Google fonts used by the app.
