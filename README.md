# LifeOS

A private daily planner for one owner. Next.js App Router, Drizzle, Neon Postgres and Tailwind v4.

## Setup

Use Node 22.19+ and npm. Copy .env.example to .env.local only on a new checkout. Set DATABASE_URL to a Neon postgresql:// URI with TLS, AUTH_SECRET to at least 32 random bytes, OWNER_USERNAME and OWNER_PASSWORD to a unique username and a strong password of 12–256 characters. Use an IANA APP_TIMEZONE. Keep credentials and seed.local.json private. Rotate any shared database password and update local and hosted configuration.

```sh
npm ci
npm run migrate
npm run seed
npm run dev
```

Visit http://localhost:3000. Use localhost for secure cookies in development. The owner credentials are read at seed time. Change the password under Settings → Account, which revokes all sessions. Reseeding preserves existing credentials and records. Keep the username stable. Copy seed.example.json to seed.local.json for private starter data. Goal, milestone and habit positions serve as seed keys. Prefix completed prerequisites with ✓. Set SEED_DEMO=false to omit sample tasks.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
npm start
```

The browser test launches a production server on localhost port 3147 with an isolated PGlite PostgreSQL database in .local. It applies the same Drizzle migrations and seed twice. Use Neon for production. Stop dev before building.

## Deployment

Import the repository into Vercel as Next.js. Set DATABASE_URL and AUTH_SECRET in the deployment environment. Provision the schema and account once from a trusted machine using the setup commands. Keep seed credentials off Vercel. Use separate databases and secrets for previews. Leave TEST_DB and NEON_DOH unset on Vercel. Deploy over HTTPS. No deployment is performed by the setup scripts.

## Decisions

- Use the Neon HTTPS driver with Drizzle. The local resolver refused Neon lookups during setup. NEON_DOH=true opts into Google DNS over HTTPS for Neon hostnames, retaining normal TLS hostname validation. Only the public hostname is sent to DNS.
- Each shipped module has its own route beneath a shared planner layout. Server actions refresh owner data. React request caching deduplicates session reads, and the router prefetches destinations. The database client is reused per runtime in Singapore (sin1). Owner records come from a signed-in session. Session IDs are random, stored as HMAC digests, and expire after 14 days. The sign-in counter uses the proxy's real IP header and username. Configure a trusted proxy that overwrites that header.
- Dates on task forms are calendar days. Check-ins use the owner's timezone. Starter dates are editable planning estimates. A freeze bridges a streak without adding a completion. Two freezes per habit per calendar month are available.
- The day ring weights priorities at 50%, habits at 30% and up to 50 focus minutes at 20%. The timer stores its end time in this browser until the owner records a flower. Reload to resume. The calendar rolls over at local midnight.
- Git checkpoints cover code only. Reverting code leaves the database intact. Back up data separately before operational changes.

- Theme edits are previewed immediately and saved after 600 ms. The signed-in server layout reads PostgreSQL before rendering. The public cookie excludes images and custom CSS. The local browser cache is advisory. A failed save stays visible for retries. The earlier refresh issue came from updating the preview without calling the save action.
- Planner backups contain personal data and must be stored privately. Restore accepts only an unmodified signed export from this owner under the same AUTH_SECRET, up to 8 MB. Export before changing the secret. Passwords and sessions are excluded.
- Run Playwright only against the test server that its config starts. TEST_DB is reserved for PGlite. Test data never uses seed.local.json. The test server uses a deliberately invalid Neon URL as a second safeguard.

## Shortcuts

Q opens Capture. Press G then T, J, A, H or S for Today, Journey, Tasks, Habits or Settings. Use ? or Ctrl/Cmd+K for the navigation sheet. Space activates a focused button. Capture understands today, tomorrow, ISO dates, 15m and !1 through !3.


### Control library decisions

Open /settings/kit after signing in for visual and keyboard checks. The page stays out of navigation. Radix handles focus, overlay dismissal, ranges, multi-state controls and keyboard navigation. The searchable choice list preserves HTML form names, and date selection uses React DayPicker with local calendar dates. Accent entry accepts hex directly and uses the browser eyedropper where available. Numeric range fields commit on blur. Custom styling applies to semantic buttons, text fields and dialogs throughout the planner. The build guard checks explicit native select, colour, date, time and range elements outside the UI directory. Dynamic field types also need review.
### Material performance
The M3 Chromium trace at 1280×720 in headless Playwright on this PC measured 23 animation callbacks per second and 52 DrawFrame events over 2.2 seconds of scripted Today scrolling. This misses 60 fps. The trace test reports throughput without treating hardware speed as a functional assertion. Lite mode removes panel blur. Six finishes share contrast calculations and token lighting. SVG displacement is omitted to avoid additional cost.

### Theme gallery

The 44 presets cover nine collections. Favourites and schedules are part of the active theme configuration. Selecting a fresh preset replaces its schedule, keeping favourites. Add whole-hour switches in the configured timezone. The studio previews the editable theme directly while other planner routes follow the clock. Auto Day Cycle uses a daylight, dusk and low-blue sequence. Image palette extraction runs ten iterations of three-cluster k-means on a local 48×48 sample. Contrast tests exercise body and muted text over extreme backgrounds and foreground choices for accent buttons. They do not certify every rendered state.

### Artwork and storage

The public/art manifest lists original WebP panoramas, compact versions and 25 procedural silk wallpapers. The primary scene uses the original alpine panorama. Settings → Theme → Background accepts images. Resize and WebP conversion take place in the browser, followed by server-side re-encoding. Only metadata and asset references are persisted in PostgreSQL. For deployment connect a **private** Vercel Blob store and configure BLOB_READ_WRITE_TOKEN. Local development without a token uses ignored .local/assets files. PGlite tests use local files even when a token exists. Keep the same storage backend when moving data and back up the files separately. Exported themes reference private images on the same installation. Legacy inline-image presets require re-upload before saving. No existing data was rewritten. Resetting the planner does not purge the asset library.

### Public surface

The public tour uses static demo examples. Settings → Edit public page is the only place to approve and publish the byline, bio and HTTPS profile link. A draft can be seeded with publicAuthor in seed.local.json. The default withholds unreviewed text. Disable the public page to redirect visitors to sign-in. SITE_URL sets the absolute social preview origin. Sign-in lasts one day or 30 days if Remember this device is enabled.

### Personal workspace

The capsule counts open priorities, unlogged habits and the remaining portion of a 50-minute daily focus goal. Focus mode isolates one suggestion and shares the active timer. Settings → Make LifeOS yours supports ten named layouts. Drag rows or use arrows, toggle visibility and half/full width, and save under a new name to duplicate. Small screens stack widgets. The walkthrough saves its current step. Completion sounds are opt-in and suppressed in calm mode or during quiet hours. Badges, greeting and initial destination live under Preferences.
