<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Stack

- **Next.js 16.4.6** (App Router) + React 19 + TypeScript + Tailwind CSS v4
- **PostgreSQL** via Prisma ORM (local only for now: there is no production
  database or deploy yet; the planned app host is Vercel)
- **Auth**: JWT in httpOnly cookie (`token`), bcryptjs password hashing

## Commands

```bash
npm run dev          # dev server
npm run build        # production build
npm run lint         # ESLint (flat config)
npm run db:generate  # regenerate Prisma client (run after schema changes)
npm run db:push      # sync schema to database
npm run db:seed      # dev fixtures (see below)
npm run db:constraints # lowercase-email CHECK (after db:push)
npm run db:rate-limits # rate-limit table (idempotent; db:push also creates it)
```

`npm test` runs Vitest (`tests/**/*.test.ts`). It needs `npm ci` and a
local PostgreSQL with `DATABASE_URL` in `.env`. `vitest.config.ts` points `DATABASE_URL` at `<dev db>_test` on the
same server, or at `TEST_DATABASE_URL` (shell or `.env.test.local`; its name
must also end in `_test`), then runs `prisma db push`, which creates the
database if the role may (otherwise run `createdb virtual_buddy_test`), and
`npm run db:constraints` against that same test database.
The guard rejects non-localhost hosts, but a tunnel on 127.0.0.1 passes it:
the `_test` suffix is the real safeguard. `tests/isolation.test.ts` truncates
every table in its `beforeAll`; a new test file must set up its own rows.
Route handlers are called directly with `getCurrentUser` mocked. The suite
covers cross-business reads/writes and concurrent double booking.
`tests/api-input-fuzz.test.ts` globs every `app/api/**/route.ts` handler
(checked against the files on disk, and that each is wrapped by `apiEndpoint`).
It builds a fresh set of real fixtures before each handler and a valid request
per route from its own contract (`baseFor`: e.g. `businessId` in the query for
business-schedule and schedule-block, `dates`/`hours` with `start`/`end`,
`serviceIds`, `days`, a real free slot to book). Every valid request must
answer 2xx. It then breaks one value at a time (a route param, one query param
over the valid query, or one body field over the valid body), with values that
the shared boundary rejects and values that pass it but are wrong for the route
(missing id, past instant, over-limit text, `[{}]`, `[null]`), plus whole-body
`{`, `[]` and `null`. The valid request runs first, except DELETE, which runs
it last. Each private handler needs at least one broken-value probe that keeps
the base's route ids and its query `businessId`/`id` and still reaches it
(the same names in the body still count); more than 1000
probes in total must get past the boundary. Booking uses a dated slot (with
`slotId`); rescheduling uses a weekly one. Any 5xx or leaked Prisma text fails
it. Another pass sends each schedule handler's valid request (business-schedule,
venues, weekly, schedule-block; it asserts there are 10) as the owner of another
business and requires 403/404; where the request names the first owner's rows,
it also sends the intruder's own `businessId` and requires a non-2xx. Then the
owner repeats the request and must get 2xx. A pass without a
session requires 401/403 from every handler not in its explicit public list;
add a new public route there deliberately.

`db:seed` runs `prisma/seed.ts` through `tsx`. It writes every row with an
`upsert` on a pinned id in the 9000 block, so it is idempotent and does not
wipe anything. Sign in with `owner@virtualbuddy.test` / `password123`; there is
also a `client@` and a `banned@` variant, the latter barred from the studio so
the 403 booking path is reachable.

Gotcha: the project is CJS (no `"type": "module"` in package.json), so
`tsx` refuses top-level `await`. The seed wraps its body in `main()`.

## Database

- Schema: `prisma/schema.prisma` — models use `@@map` to snake_case table names (e.g., `User` → `users`)
- All models have a `state: boolean` field — always filter with `state: true` in queries (soft-delete pattern)
- After editing `schema.prisma`, run `npm run db:generate` then `npm run db:push`
- An API 500 with an empty body after pulling schema changes usually means
  the local database is behind the schema (e.g. missing `businesses.cantonCode`).
  Preview with `npx prisma migrate diff --from-url "$DATABASE_URL"
  --to-schema-datamodel prisma/schema.prisma --script`, then `npm run db:push`
  and `npm run db:constraints`

## Auth

- `app/lib/auth.ts` — `hashPassword`, `comparePassword`, `generateToken`, `verifyToken`, `getCurrentUser`
- `getCurrentUser()` reads the JWT from the `token` cookie (not an `Authorization` header)
- Login sets an httpOnly cookie with `secure: process.env.NODE_ENV === "production"`

- The session lasts 1 hour from login, not from the last activity. `AppLayout` leaves
  for `/login` when `sessionSeconds` (from `/auth/me`) runs out, or when any `client.ts`
  request gets a 401 (`app/lib/session-ended.ts`); it confirms with `/auth/me` first

## API Routes

- All routes live under `app/api/v1/<resource>/route.ts` (versioned)
- `app/api/health` is intentionally unversioned (infrastructure-level)
- Use the `ApiResponse` class and `ApiResponseCode` enum from `app/lib/api/responses.ts` for consistent responses
- Helpers in `app/lib/api/`: `parsePagination`, `sorting`, `ranges`, `boolean`
- **Never call `fetch` directly from a component.** Use `app/lib/api/client.ts`
  (`apiGet`/`apiPost`/`apiPut`/...). It unwraps the `ApiResponse` envelope and
  the two bare routes (`/auth/me`, `/auth/register`) into one shape, and returns
  a `ApiResult<T>` discriminated union. Branch on `.ok` and surface `.message` —
  collapsing failures to an empty list is what hid the envelope bug for weeks
- Path alias: `@/*` maps to project root (`./*`)
- `ownerId` on `appointment` and `notification` means the **owner user id**,
  not a business id. `business?ownerId=` takes the user id too
- `startTime`/`endTime` are `DateTime` columns but the API exchanges them as
  `"HH:mm"` strings. Go through `app/lib/api/times.ts` rather than
  `new Date(...)` — the raw ISO string used to leak straight into the UI
- **Always `await` the helpers in `app/lib/auth.ts`.** They are `async`, and a
  forgotten `await` leaves a truthy Promise in a boolean context — that bug once
  made login accept any password, and neither the type checker nor the linter
  caught it

## Conventions

- Tailwind CSS v4 via `@tailwindcss/postcss` — no `tailwind.config.js`
- ESLint flat config (`eslint.config.mjs`) with custom `globalIgnores` overriding eslint-config-next defaults
- `app/layout.tsx` uses `LayoutProps<">"` — a Next.js 16 typed-routes feature
- Table kit lives in `app/components/table/`: `Datatable.tsx` (generic, presentational)
  pairs with `Pagination.tsx` (dumb, driven by props)
- `Datatable` sorting is **controlled** — it never reorders `rows`, it only emits
  `onSortChange` so the page can refetch. Selection is **uncontrolled** (internal
  `Set`, pruned to visible rows on change)
- A `Column`'s `key` is its identity, not a field name. If the column is sortable
  and the key is not a field the route accepts, set `sortBy` explicitly —
  otherwise the header click sends a value `parseSorting` rejects with a 400
- React Compiler lint rules are on: no `setState` inside `useEffect`. Adjust state
  during render when syncing to changed props instead

## Commits

Format is [Conventional Commits](https://conventionalcommits.org), English only.

```
<type>(<optional scope>): <description>
```

- **Types**: `feat`, `fix`, `refactor`, `perf`, `docs`, `style`, `test`, `build`, `ci`, `chore`, `revert`
- **Scopes**: the module touched — `auth`, `api`, `schema`, `dashboard`, `ui`
- Lowercase type, lowercase description, no trailing period, ≤72 chars in the header
- Description states *what changed and why*, in the imperative: `add`, not `added` / `adding`

```bash
feat(api): add register route
fix(auth): point client fetches at v1 auth routes
refactor(schema): add state column to tables
chore(deps): add husky and commitlint
```

Enforced by `commitlint.config.mjs` via a husky `commit-msg` hook. A non-conforming
message is rejected at `git commit` time. Bypass deliberately with
`git commit --no-verify` only for throwaway/WIP commits.

**Not enforced by tooling — check these yourself before committing:**
- Spelling. commitlint validates structure, not typos (`tebles`, `pasword` have both landed in this history).
- Clarity. `fix: change the to remove token cookie` passes the linter but is useless in a `git bisect`. Name the module and the intent.
- Atomicity. One logical change per commit — don't mix the API v1 move with unrelated edits.

## Rules

- Modify AGENTS.md y MEMORY.md after each task

## Booking calendar

- Public availability comes from `GET /api/v1/service/[serviceId]/slots`. Use
  its timestamps when posting a booking. The API confirms automatically and
  checks the timestamp again under the professional’s PostgreSQL transaction lock.
- Weekly hours and dated openings use Costa Rica wall-clock values. Bookings
  and business-wide blocks store instants. Format those with
  `app/lib/calendar.ts` so browser timezones do not change what users see.
- Set `RESEND_API_KEY` and `BOOKING_EMAIL_FROM` (a verified Resend sender) in
  the server environment to email both parties. The booking is committed before
  email submission, and its API response includes the email outcome.

- Existing appointments with `pending` came from the earlier request flow or
  seed fixtures. Keep their stored status until the owner resolves them.
  Booking confirmation status is separate from the email submission outcome.

## Hydration diagnostics

- RootLayout tolerates extension-injected attributes on the root html element
  with suppressHydrationWarning. Keep this exception scoped to html.
- If a development hydration diff shows unfamiliar attributes on `html` or
  `body`, compare the server response with the live DOM in a clean browser
  context. Browser extensions can modify the DOM before React hydrates.

## Owner agenda

- The owner dashboard opens on Agenda. Keep the daily details and month cells
  in Costa Rica time. Fetch the whole visible grid using `dueDateFrom` and
  exclusive `dueDateTo` on appointment GET, and follow the returned pagination.
- Schedule block GET accepts `from` and `to` to find overlapping blocks for
  the grid. The availability panel omits the range to show current blocks.

- Selecting a date in Agenda opens the day timeline. Double-click a timeline
  event or use its details button to open the appointment dialog.
- Appointment descriptions are optional booking notes. In appointment GET,
  only the owner agenda query (matching ownerId and businessId) includes the
  description and client contact details. Restart a running Next dev server
  after generating the Prisma client for a schema change.

- Day view has no return button: "Mes" in the view switcher goes back, keeps
  the selected date and restores focus to that day in the grid.
- Agenda is the calendar (Día, Semana, Mes) and Reservas is only the list.
  A date picked in Reservas opens in Agenda. Mis citas keeps the four views.
- The business is switched from its card in the sidebar (`SidebarBusinessIdentity`);
  more than eight businesses add the searchable `BusinessSelector` below it.

- The Catalogs and Services panel uses the agenda's indigo and lavender
  palette. Keep the catalog filter and service list scoped to the selected
  business. Reuse the existing catalog and service endpoints for edits.

- The Availability panel separates business-wide blocks from the selected
  service's weekly hours and dated openings. Keep full-day end dates inclusive
  in the form and convert them to an exclusive midnight in the block request.

## SEO and brand assets

- `app/lib/site.ts` builds the public origin used by `metadataBase`, canonical
  URLs, Open Graph images, `robots.txt` and `sitemap.xml`. Order:
  `NEXT_PUBLIC_SITE_URL`, then Vercel's `VERCEL_PROJECT_PRODUCTION_URL`
  (as `https://`), then `http://localhost:3000`. On Vercel nothing needs
  setting; set `NEXT_PUBLIC_SITE_URL` (Vercel project environment variables)
  only for another domain, as the full origin with scheme, e.g.
  `https://<domain>`. `NEXT_PUBLIC_*` is inlined at build, so redeploy after
  changing it. A value without a scheme makes `new URL()` throw and the build
  fail. Off Vercel and without it, nothing fails but every URL points at
  localhost, so search engines index nothing useful.
- Root metadata is Spanish (`lang="es"`, `es_CR`) with a `%s · Virtual Buddy`
  title template. Never put `alternates.canonical` in a layout that wraps other
  pages: children inherit it. Set it per page.
- `app/robots.ts` keeps signed-in areas and `/api/` out. `app/sitemap.ts` is
  rendered per request (the build never needs the database) and lists public
  businesses and their active services; the query is cached for an hour with
  `unstable_cache`, which never stores a failed call. If the database is
  unreachable, that one response has only `/` and `/explore`. Business and service detail pages are client components, so
  their titles come from `generateMetadata` in a sibling `layout.tsx`: unknown
  ids get `noindex`, a database error falls back to a generic title, and they
  pass the parent's `openGraph.images` on because a page-level `openGraph`
  replaces the root one.
- "Public" means `publicBusinessWhere` (`app/lib/public-business.ts`): the
  business and its owner's account are active. The directory, business
  detail, sitemap and both detail `generateMetadata` share it; keep them
  together.
- Brand images are rendered with Lienzo from the designs in `design/brand/`.
  Lienzo is the owner's internal JSON-to-PNG tool and is not public; without
  it, each JSON still records the image's size, colours, shapes and text, so
  it can be redrawn by hand. The JSON files are the reference for every
  colour and position (e.g. the icon's light dot, the card's `#4338ca`
  background). The same design gives byte-identical output on the same Chrome:
  - `icon-512.json` -> `app/icon.png`; `apple-icon-180.json` -> `app/apple-icon.png`
  - `social-card.json` -> `app/opengraph-image.png` and `app/twitter-image.png`
    (content kept inside the centred 630x630 so square crops such as
    WhatsApp's still show it); alt text in the matching `.alt.txt` files
  - `favicon-16/32/48.json` -> three PNGs, then
    `node design/brand/make-ico.mjs app/favicon.ico <16.png> <32.png> <48.png>`
    packs them (it re-reads the result as a self-check).

## Public directory

- Explore loads active businesses across all owners from the paginated
  directory endpoint. The directory and public business detail share a safe
  projection containing active catalogs and services, plus a booking flag.
  Keep account details out of public responses.

## Personal calendar

- The owner agenda and Mis citas share AppointmentCalendar and AgendaDay.
  Personal queries use `mine=true&business=true` on appointment GET. The
  server scopes `mine` to the authenticated client even when an owner is
  signed in. Keep business blocks and owner controls in business mode.

## Help center

- `app/lib/help.ts` is the only source for the search, topics and questions.
  Never write an answer elsewhere. Each answer describes what the app does today
  and quotes its real button labels: change both together.
- Empty topics never show. Routes must exist (tests/help.test.ts checks pages
  and Panel sections). Keywords hold words people would type that the text lacks.
- WhatsApp is the only support channel; its message is fixed and carries no
  account data. Do not add email, tickets, hours or response times until real.
- /help is public: it must read well without a session. The greeting uses
  `useAppAccount().user`.

## Notification inbox

- The page and the header bell share one store (`NotificationCenter`, mounted by
  AppLayout): one request, one copy of each notice. Never fetch notices apart.
- Read and archive marks live in `notification_states`, one row per person and
  notice. PATCH /api/v1/notification writes only the session user's marks and
  never the notice or its appointment. No row means unread and not archived.
- A notice has one context: an own appointment is personal even in an own
  business; the rest is business. Titles come from `describeNotice`; its kinds
  are the ones the server really writes (app/lib/notifications.ts).
- Opening a notice marks it as read. Its links only navigate, never act.
- Group by reception day in Costa Rica time. Keep reception time and
  appointment date visibly apart.
- Run prisma/proposals/0011_notification-states.sql before deploying.
- Tailwind container variants are `@max-2xl:`; `max-@2xl:` compiles to nothing.

## Profile and navigation

- AppLayout uses AppIcon for every main navigation item. The profile picture
  is a user-supplied HTTP(S) URL, with initials as its preview fallback.
- Profile endpoints are scoped to the signed-in user. The collection POST
  updates the latest active profile or creates the first profile under a
  user row lock. An empty picture string restores initials.

## Owner and client workflow

- An account can own several businesses. Panel shows the onboarding form
  when it has none and a "Nuevo negocio" button otherwise, which reuses the
  same form with a cancel action. It adds the business from the POST
  response to the list before reloading, so Panel never shows another one.
  The form is in Spanish ("Crea tu negocio" / "Nuevo negocio"). Opening it
  focuses the name and scrolls to the top; cancelling returns focus to the
  button; creating focuses the Panel h1 (`#business-title`, tabIndex -1).
  Business POST caps the name at 100 and the description at 1000 characters
  (it is public in the directory); there is no per-account business cap yet.
- The same account can manage businesses and make personal bookings. Keep
  Panel scoped to the selected business and Mis citas scoped to the client
  identified by the session. The workflow audit is in flujo-dueno-y-cliente.txt.

- Mi perfil edits the signed-in user's name, surname and phone via
  `PUT /api/v1/user/[userId]`. Verify the target against the session user ID.
  Sign-in email and password need a separate verified change flow.

## Ownership checks

- Every write and private read scopes by the session: filter Prisma with
  `business: { ownerId: currentUser.id, state: true }` (or `ownedService`),
  never trust a `businessId`/`inventoryId` from the body. Check the target of
  a move too. Not-owned answers 404; acting on another account answers 403.
- User routes are self-only (no admin role yet): `GET /user` lists only the
  session user. Inventory and item GET default `state` to `false` when the
  query omits it, so pass `state=true` to list active rows.
- `GET /business` and `GET /catalog` (list and by ID) are owner-only
  (session required); public data comes from `/api/v1/directory`.
- Register returns the user without its hash and sets only the cookie.
  Emails are stored lowercased and trimmed: the CHECK `users_email_lowercase`
  enforces it, so `@unique` also blocks case-only duplicates and login and
  register look up the normalized email exactly. Never use
  `mode: "insensitive"` on email: Prisma turns it into ILIKE, where `%` and
  `_` act as wildcards and leak which emails exist.
- `prisma/sql/users-email-lowercase.sql` (`npm run db:constraints`) aborts
  on case-only duplicates, then lowercases existing rows and adds the CHECK.
  Prisma cannot declare it and `db push` keeps it, but
  `db push --force-reset` or recreating `users` drops it: run
  `db:constraints` again afterwards.
- Before running the CHECK on any database that already has users (the
  first production database included), in one release with no gap between
  steps 2 and 3 (any other order locks out users who type their email with
  capitals):
  1. In `psql` or the provider's console (`prisma db execute` prints no rows),
     run both queries and resolve every row by hand:
     `SELECT lower(btrim(email)), count(*) FROM users GROUP BY 1 HAVING count(*) > 1;`
     `SELECT id, email FROM users WHERE email ~ '[^\x20-\x7E]' OR email <> btrim(email, E' \t\r\n');`
  2. Run `DATABASE_URL="<database url>" npm run db:constraints` with that URL
     passed for this one command only; check its host first and never edit
     `.env`.
  3. Deploy the code. The app host runs neither `db push` nor this SQL.
- Notifications are written by the server inside booking transactions; the
  notification API never creates or edits them (PATCH stores personal marks).

## Unified business availability

- Hours are set only on the calendar (`WeeklyHoursGrid`: drag to mark or
  erase, day name to open or close). Do not bring back Desde/Hasta fields,
  the list view or the per-service panel; old per-service rows are only
  removed from the day detail (`LegacyHours`).
- "Agregar fechas" picks days on one calendar with one-tap periods
  (`periodPresets`); do not bring back a Desde/Hasta pair of calendars.
  "Inicio y fin" is the default way and comes first (owner's request,
  2026-12-29): one tapped day is already valid and the second tap makes the
  range; Desde/Hasta are buttons that restart or change the end. "Días sueltos"
  toggles days one by one. Presets are shortcuts after them, in the
  owner's order: Hoy, Mañana, Esta semana, Próximos 15 días, Resto del mes, Mes
  siguiente.
  Service and venue are optional there (owner's request, 2026-12-29) and start
  undefined: POST sends explicit `null` and the server writes `Availability`
  windows, one row per active service, with optional `venueId` and
  `replacesWeekly` (SQL `0009_open-availability.sql`, needed before deploying).
  Each service cuts them by its own duration; services created later are not
  included. The day detail shows and removes those rows as one
  (`DELETE ?openingId=`). Both defined, editing and group events keep using
  `FlexibleAvailability`, which needs service and venue.
  Days and hours sit side by side from `lg`; below it they are two steps. The
  summary and save button stay in a sticky bar; the pair must fit in 1440x787.
- Business blocks are made and removed on the same calendar ("Bloquear
  tiempo", rules in the `BlockEditor` entry below) and always
  removed through `removeBlock` (`dashboard/remove-block.ts`). `ScheduleBlocks` no longer exists; do not add
  a second calendar or a separate form for blocks.
- Disponibilidad opens AvailabilityPlanner. Its habitual editor writes one
  shared set of weekday hours and one venue per business, for the chosen
  services, using WorkingHours with venueId. Legacy rows stay stored and
  apply to services without a managed schedule. Legacy endpoints edit only
  rows without a venue.
- FlexibleAvailability stores an independent configuration per date, with
  concrete FlexibleSlot rows. A replacement suppresses weekly hours for the
  selected business on that date. Dated openings and other flexible entries
  still apply. Published flexible slots take priority over overlapping weekly
  turns. Reservations and business blocks always take priority.
- Public availability and booking share availableSlots in app/lib/booking.ts.
  Booking, cancellations and schedule edits serialize under the PostgreSQL
  advisory lock for the owner account. Businesses without an owner use their
  business lock. One group event has one slot and capacity shared across
  confirmed and pending appointments. Cancelled appointments release seats.
- Appointment.venueId preserves the assigned venue when schedules change.
  Edits to dated configurations with active reservations are rejected. Venue
  changes that would affect upcoming reservations are also rejected.
- The Prisma change is additive. Run db:generate and db:push, then restart
  any running Next development server so it uses the generated Prisma client.

## Production audit

- The audit and proposed implementation gates are in AUDITORIA_APP.md and
  ROADMAP_IMPLEMENTACION.md. Findings describe the audited working tree,
  including existing untracked availability files at that time. Subsequent
  launch preparation is authorized by the owner and tracked in RELEASE_PLAN.md.
- Run destructive test setup only against a dedicated disposable test
  database. The audit used a newly created database instead of the existing
  development or shared test databases.

- A Spanish infographic summarizing the production audit was generated for
  sharing. Its status labels reflect AUDITORIA_APP.md, dated 2026-11-30.

## Commercial launch preparation

- PRODUCT_BACKLOG.md records story status and evidence. BUSINESS_RULES.md
  distinguishes current rules from proposals. Release gates and decisions
  are in PRODUCTION_CHECKLIST.md and DECISION_LOG.md.
- The owner approved an accompanied pilot. The later backend sprint explicitly
  authorized PostgreSQL rate limiting, superseding the earlier pending proposal.
  The additive table was tested in disposable databases and created locally;
  no remote schema or public deployment was changed.
- Legacy service GET returns only published active data. Internal schedule
  expansions and availability/workingHours reads are scoped to the owner.
- proxy.ts checks write origins and adds a fresh request ID. Authorization
  stays in route handlers. CSP currently restricts framing, base and objects.
- prisma/proposals/0001_baseline.sql is a review proposal, outside the
  migrations directory. Do not apply it to existing databases as a migration.
- CI is prepared with an isolated PostgreSQL container and no deployment
  step. Remote CI, staging HTTPS, backup restoration and email delivery
  remain unverified until those environments and credentials are supplied.

## Backend sprint contracts and operations

- BACKEND_SPRINT.md records initial solved/pending tasks, acceptance, files and
  evidence. API_CONTRACTS.md is the frontend contract; the original audit stays
  historical. Node 24 is selected by .nvmrc and CI. Keep package-lock.json.
- Every v1 handler exports through app/lib/api/endpoint.ts. Its input boundary
  validates object JSON up to 64 KiB, common types/Int32 IDs, route parameters,
  and pagination offsets. Keep semantic validation and ownership in handlers.
  Do not catch database failures and falsely return unauthenticated.
- Rate limiting uses RequestRateLimit / request_rate_limits in PostgreSQL.
  Before running this version on another database execute npm run db:rate-limits
  and db:generate; the specific SQL is additive. Do not apply the baseline
  proposal to an existing database. The baseline proposal predates this table.
- RATE_LIMIT_SECRET (or JWT_SECRET fallback) must match across instances. Trust
  no client IP header unless RATE_LIMIT_TRUST_PROXY is explicitly configured.
  Vercel mode also requires platform VERCEL=1. Custom proxies must strip and
  overwrite RATE_LIMIT_IP_HEADER and prevent direct origin access. Unconfigured
  anonymous traffic shares one conservative budget. Storage failures stop with
  503; exhausted budgets return 429 plus Retry-After and RateLimit-* headers.
- Counter expiration is logical. Physical cleanup is not scheduled yet.
  scripts/rate-limit-maintenance.mjs defaults to inspection; --apply deletes at
  most 1000 counters expired for over a day. Never user/business records.
- RATE_LIMIT_TEST_BYPASS=1 only works with NODE_ENV=test. Direct limiter and
  production HTTP checks must exercise the real shared store. Use a fresh,
  disposable localhost database ending in _test for every destructive suite.
- Public slots expose capacity and remaining. Appointment reads and filtering
  expose flexibleSlotId; writes still use slotId from the public slot. Owner
  participant queries require ownerId=session.id and businessId; mine remains
  session-scoped. Group participants are existing appointments, not a new model.
- Appointment GET (collection and detail) adds `session` (VB-124) through
  `withSessions` in app/lib/booking.ts: mode, capacity, occupied, remaining of
  the dated slot, read without state filters so history survives; null for
  weekly slots. Never add participant data to it.
- Keep authorized appointment history when its service is deactivated. Public
  discovery still requires active owner, business, catalog and service. The
  client cannot cancel yet; owner cancellation remains the implemented contract.

## Frontend sprint

- FRONTEND_SPRINT.md records FE-01 to FE-05, evidence and limitations.
  SOLICITUD_BACKEND_FE_GRUPOS.md proposes session metadata for authorized
  personal/historical appointments; do not implement it implicitly in frontend.
- authNavigation in app/lib/auth-navigation.ts validates a service-only next
  destination and preserves it in login/register links. Intent booking/business
  changes navigation, never permissions. A service return takes precedence.
- Owner calendar presentation joins paginated appointments with GROUP slots from
  business-schedule for the visible date range. calendarEvents is a display
  projection only; negative group IDs must never be sent as reservation IDs.
  Participant actions use each real appointment. Show empty configured groups.
- Personal calendars must never fetch the owner's private schedule or participant
  contacts. Without metadata, do not invent mode/capacity from a single slot ID.
  Multiple active reservations establish an archived group; cancellations alone
  in an EXACT slot do not. Unknown historical capacity remains explicitly unknown.
- Reuse DatedEditor, AppointmentCalendar, AgendaDay and their existing dialog.
  Preserve Costa Rica dates, focus restoration and the indigo/lavender palette.
- Auth forms declare `method="post"`: a submit before hydration must never put
  the password in the URL (tests/frontend-ui.test.ts guards it). For themes see
  «Apariencia Claro, Oscuro y Sistema».
- Input/Select connect labels and errors with stable IDs. Auth errors focus once
  per error change. Prefer Spanish UI text and specific private-page metadata.
- Review browser flows on localhost in this local test setup: requests from
  127.0.0.1 received Origin 403. Do not bypass origin protection; coordinate
  hostname/proxy verification with backend.
- The frontend sprint passed Webpack production compilation and the isolated
  suite. Turbopack could not bind its internal port in this environment, even
  after escalation/Node 24. No build configuration was changed to hide that.

## Integración Jira + Codex — Virtual Buddy

### Gestión del proyecto

Jira es la fuente oficial de historias de usuario, tareas, bugs, prioridades y criterios de aceptación.

- Proyecto: Virtual Buddy. Clave: `VB`.
- Frontend: responsable de UI, UX y experiencia de usuario.
- Backend: responsable de APIs, arquitectura, seguridad, base de datos e infraestructura.
- Auditorías y roadmaps del repositorio aportan contexto técnico; no sustituyen el alcance y los criterios aprobados del ticket de Jira.

### Antes de implementar

1. Consultar el ticket de Jira correspondiente al proyecto `VB`.
2. Leer su descripción y todos sus criterios de aceptación.
3. Verificar responsable, estado y dependencias, incluidos los bloqueos relacionados.
4. Analizar el código existente y el estado del árbol de trabajo antes de editar.
5. Proponer un plan de implementación que identifique alcance, archivos, coordinación y pruebas.
6. Solicitar aclaración cuando los requisitos sean ambiguos. No inventar datos de Jira si no hay acceso al ticket.

### Durante la implementación

- Trabajar únicamente en el alcance del ticket.
- Por decisión expresa de la propietaria del 2026-12-02, trabajar frontend en una sola rama compartida por sprint: actualmente `codex/frontend-sprint-1`. No crear una rama por ticket frontend. Conservar commits independientes por cambio lógico e identificar el ticket en cada commit y en el Pull Request. Esta decisión sustituye la regla anterior de ramas frontend por ticket; no cambia la organización de ramas de backend.
- Reutilizar los componentes, utilidades y modelos existentes; no duplicar implementación.
- Evitar conflictos con el otro desarrollador: respetar cambios existentes y coordinar archivos o dependencias compartidos.
- No cambiar contratos de API sin coordinación entre frontend y backend; preparar una solicitud técnica con contrato esperado cuando sea necesario.
- Ejecutar las pruebas correspondientes al cambio y registrar resultados verificables.
- Mantener el identificador `VB-<número>` en la trazabilidad del Pull Request y los commits de implementación, respetando Conventional Commits en inglés y el límite de 72 caracteres. La rama compartida frontend se identifica por sprint.

### Al finalizar

Preparar un borrador de comentario para Jira con:

- Resumen de implementación.
- Archivos modificados.
- Pruebas realizadas.
- Resultados, distinguiendo lo verificado de lo pendiente.
- Criterios de aceptación cumplidos, con evidencia.
- Riesgos o pendientes.
- Referencia al Pull Request; si todavía no existe, indicarlo sin inventar una URL.

Solicitar aprobación antes de actualizar Jira, incluido publicar comentarios, modificar campos o transicionar estados. Cuando la implementación esté lista para revisión, proponer el paso a **Code Review** y ejecutarlo únicamente tras esa aprobación, verificando la transición real disponible en Jira.

No mover automáticamente un ticket a **Terminado**: requiere revisión humana y validación de sus criterios de aceptación. No eliminar tickets, cambiar responsables, modificar prioridades, cerrar sprints ni publicar versiones sin autorización. No realizar merges ni despliegues automáticos sin aprobación.

Mantener la trazabilidad entre Jira, GitHub y las implementaciones realizadas por Codex. La disponibilidad técnica de una herramienta de escritura no equivale a autorización para utilizarla. Para verificar conexiones, usar únicamente lecturas del proyecto y de los permisos; no crear tickets de prueba ni ejecutar transiciones de ensayo.

### Backlog Jira: estado comprobado y propuesta (2026-11-30)

- Proyecto VB ID10067, board68 team-managed. Inventario inicial de fase B: 12 épicas y 14 elementos de trabajo. Inventario posterior aprobado: 167 tickets, todos Por hacer; implementación local y estado Jira son conceptos distintos. Ver JIRA_MAPPING.md y snapshot docs/jira/JIRA_INVENTARIO_2026-11-30.json.
- PRODUCT_BACKLOG.md conserva el catálogo de 57 HU, 16 TECH y 14 QA reconciliado con Jira tras aprobación; claves reales y 66 subtareas en JIRA_MAPPING.md. Jira sigue siendo la fuente oficial. docs/archive/PRODUCT_BACKLOG_PRE_JIRA.md preserva IDs locales antiguos VB-001…VB-042, que no son claves Jira.
- No ejecutar cambios masivos hasta aprobación explícita del plan. Releer Jira antes de cada lote para evitar duplicados y preservar descripción previa, comentarios, adjuntos e historial. VB-13 es canónico propuesto de dependencias; VB-15 se conserva sin cerrar. VB-25 conserva coordinación de contrato grupal.
- Las identidades están confirmadas: Lizbeth Montero FE/PO (712020:e352c4bb-716a-44db-bc21-92411ad0e14e) y German Alonso, cuenta alonso montero, BE (557058:c87bdf86-d13e-4f4f-b962-97ff5be3b90c). No confundir a Mauricio con Backend Lead. Asignaciones del plan aprobado aplicadas y verificadas.
- Board68 admite sprints tras habilitación autorizada el 2026-11-30. Sprint1 nativo ID35 está future, no iniciado. Sigue sin existir Code Review: no usar Listo para representar revisión. Otros cambios de tablero/workflow requieren autorización.
- Metadata de creación no expone Sprint, fixVersions, Story Points u Original Estimate. fixVersions sí se pudo editar y fue aplicado; Sprint/SP/estimación permanecen como planificación descrita hasta disponer de campos/configuración, sin adivinar customfield IDs. Seis conversiones Task→Story ejecutadas y verificadas con sus claves originales; no recrear esas historias.
- La allowlist persistente personal sigue en lectura; OAuth añadió write:jira:agent-interface tras aprobación explícita. La escritura de esta tarea se habilitó solo en el cliente temporal con operaciones restringidas a VB. Futuras mutaciones requieren su autorización correspondiente; seguir JIRA_INTEGRACION.md.
- Reutilizar código de reservas y sprints backend/frontend ya comprometidos; priorizar brechas y evidencias remotas. Piloto acompañado no omite gates P0. No asignar todos los candidatos de SPRINT_PLAN.md sin conocer capacidad real.


### Organización Jira ejecutada y verificada (2026-11-30)

- La propietaria aprobó la fase B y autorizó la ejecución del backlog. Fases C/D completadas para tickets, criterios, responsables, prioridades, versiones y dependencias. Ver INFORME_JIRA_BACKLOG.md y JIRA_MAPPING.md actuales; docs/archive/JIRA_MAPPING_FASE_B.md conserva el plan aprobado.
- Resultado: 167 tickets, 12 épicas conservadas, 57 Stories, 16 TECH Tasks, 14 QA Tasks, VB-15/VB-25 complementarios y 66 subtareas. 141 creados, 13 existentes con descripciones/campos completados; seis conversiones Task→Story conservan claves. 184 relaciones verificadas. VB-15 conserva sus campos y se vincula como duplicado de VB-13; no cerrarlo.
- Los 167 permanecen Por hacer. No hubo transiciones, comentarios, adjuntos, borrados, merges, despliegues ni publicación de versión. Implementación local no implica Done.
- v0.8 ID10000 y v0.9 ID10001 creadas released=false/archived=false. fixVersions funcionó por edición nativa pese a ausencia en metadata de creación; aplicado a 62 padres y 18 subtareas. Prioridades nativas verificadas también en las 66 subtareas. SP/estimación permanecen en descripción; no inventar campos.
- Sprint 1 tiene cola mínima en Jira con sprint-1-ready: VB-14,13,16,17,19,21,20,92,25 y subtareas VB-124/125. Estado inicial histórico: board68 no admitía sprints. Después se habilitó con autorización y existe VB Sprint 1 ID35 en future, sin fechas/capacidad comprometida. No iniciar sprint ni usar candidatos extras como compromiso sin dimensionar.
- Mapeo real de los 87 padres y 66 subtareas en JIRA_MAPPING.md. Reconsultar Jira antes de implementar; no recrear por confundir IDs lógicos HU/TECH/QA con claves reales. Snapshot posterior sin correos/credenciales en docs/jira/JIRA_RESULTADOS_2026-11-30.json.


### Sprint 1 nativo habilitado y preparado (2026-11-30)

- La propietaria autorizó explícitamente habilitar Sprints y crear/preparar Sprint1, prohibiendo iniciarlo. Función activada en configuración de VB; no se modificaron permisos, estimación, workflow ni otros ajustes.
- Jira creó automáticamente VB Sprint 1, ID35, board68. Reutilizado para evitar duplicado; único sprint de ese board en lectura final. Estado future, sin startDate/endDate/completeDate. No llamar start/close sin nueva autorización.
- Miembros nativos comprobados por MCP/JQL: VB-13,14,16,17,19,20,21,25,92 (9 padres). VB-20 conserva VB-124/125 como subtareas; no asignarlas independientemente ni contarlas como dos historias más. UI: 9 pendientes,0en curso,0hechos. Responsables sin cambios.
- SPRINT_PLAN.md y docs/jira/SPRINT_1_2026-11-30.json registran evidencia. Los informes previos que mencionan «no admite sprints» son históricos; la limitación está resuelta. No duplicar Sprint1 ni confundir sprintId35 con ticket VB-35. S2…S5 todavía no son sprints nativos.


### Orden recomendado del Sprint 1, consultado en Jira (2026-11-30)

- Recomendación de coordinación, no cambio de alcance/estado/prioridad: acordar primero el contrato en VB-25; después Lizbeth empieza VB-19 y German VB-14 en paralelo.
- FE: VB-19 (regresión del formulario grupal existente) → VB-21 (contexto de reserva) → VB-125 dentro de VB-20, después de entrega BE VB-124. BE: VB-14 → VB-13 → VB-17 → VB-16 → VB-124 → VB-92 para validación integrada final.
- VB-124 bloquea explícitamente VB-125. Prerrequisitos externos al sprint VB-40, VB-26/VB-27 y VB-45 ya tienen implementación local: comprobar evidencia antes de cerrar dependencias, no reconstruir ni incorporarlos automáticamente al sprint. Si fallan, coordinar corrección/ajuste de alcance.
- No mover tickets a Done por existencia de código; revisar criterios y registrar evidencia. La consulta de este turno no cambió Jira ni inició Sprint35.


### Entrega documental y coordinación (2026-11-30)

- Este bloque versiona documentación de organización Jira y Sprint1; no incluye código de aplicación ni autoriza iniciar el sprint, hacer push o desplegar.
- La usuaria eligió recibir las indicaciones para German como borrador de WhatsApp. No publicarlas en Jira ni enviarlas mediante herramientas; el primer ticket BE recomendado es VB-14 y el contrato compartido se acuerda en VB-25.

### VB-19 frontend — 2026-12-01

- Se consultó Jira: Sprint35 ya está activo por acción previa externa; no iniciarlo otra vez. Encargo actual autoriza estados y comentarios de tickets frontend asignados a Lizbeth, sin pedir aprobación por cada edición ordinaria; no modificar tickets de German.
- DatedEditor usa groupSessionPreview solo para validación/vista previa. El servidor sigue siendo autoridad de cupos, permisos y conflictos. No cambiar contratos/motor desde frontend.
- Al cerrar el editor, devolver foco al disparador conectado o a availability-heading si desapareció (duplicación/edición). Los errores enfocan alerta y conservan formulario; guard de envío sincrónico por ref.
- Evidencias de VB-19 y selección de tickets en docs/frontend/. 45tests en DB nueva exclusiva, buildWebpack/tipos/lint y9checksHTTP; limitaciones de entorno documentadas. Sin CodeReview nativo: usar ready-for-review y comentario, mantener noDone.

### VB-21 frontend — 2026-12-01

- BookingReturnNotice comparte el aviso y el retorno visible al servicio en login/registro. Recibe solo el destino validado por authNavigation. Autenticarse conserva el servicio, nunca retiene un cupo; la disponibilidad se vuelve a consultar al regresar.
- Evidencia en docs/frontend/VB-21.md: 14 pruebas frontend sin DB, build/tipos/lint y recorridos reales de registro, login, último cupo ocupado durante autenticación y cuenta owner/cliente. No presentar la suite completa de VB-19 como ejecutada después de VB-21.
- Rama VB-21 apilada sobre el commit local VB-19; aislar su diff con esa base al preparar PR. Sin push, merge o despliegue. VB-125 sigue bloqueado por VB-124; contrato en SOLICITUD_BACKEND_FE_GRUPOS.md requiere coordinación, no implementación unilateral.
- Registrar el contraste previo de títulos auth con prefers-color-scheme: dark para VB-63/VB-24. Las comprobaciones de este bloque no certifican WCAG ni lector de pantalla.


## Estándares globales obligatorios de frontend — 2026-12-01

- Leer FRONTEND_GUIDELINES.md y DESIGN_SYSTEM.md antes de cualquier cambio frontend. Decisión transversal explícita de la propietaria: sidebar permanente de escritorio, calendario inspirado en macOS con identidad Virtual Buddy y componentes reutilizables. No limitar estas reglas a un ticket.
- Las rutas de Panel, Explorar, negocios, servicios, Mis citas, notificaciones y perfil viven ahora en app/(app)/ bajo su layout compartido. Las URLs no cambiaron. No montar AppLayout dentro de páginas ni añadir otro menú. Marketing/login/registro siguen fuera. APIs/proxy y permisos no se mueven. Las referencias de auditorías anteriores a app/dashboard, app/services, etc. son históricas: usar la ruta física nueva para editar.
- AppLayout conserva sidebar/scroll independiente en escritorio, ancho compacto en tablet y menú expandible equivalente en móvil. Perfil actualiza el nombre del shell mediante useAppAccount tras guardado real. Clientes también pueden crear negocios: intención de navegación no equivale a rol del servidor.
- Reutilizar CalendarToolbar, MonthGrid, TimeGrid, WeekView y los selectores en app/components/calendar/. Día y semana reutilizan TimeGrid y AppointmentDetail; mes y disponibilidad reutilizan MonthGrid. Fechas/horas deben elegirse visualmente; entrada manual queda como alternativa. Año, arrastre y redimensionamiento solo si aportan valor y con alternativa accesible/soporte contractual.
- Preservar fecha al cambiar día/semana/mes, foco al volver al mes y doble clic en evento o botón de detalle. No abrir el modal en el primer clic del artículo: el segundo clic de un doble clic puede cerrarlo. No colorear ausencia de citas como disponibilidad definitiva.
- Mantener un evento por sesión grupal, participantes autorizados en detalle y metadata desconocida explícita. La API pública omite sesiones llenas: no inventar motivos de indisponibilidad ni acceder a calendarios privados para completarlos. VB-125 sigue dependiendo de VB-124/25.
- Inventario, pruebas y pendientes en docs/frontend/ARQUITECTURA_CALENDARIOS_2026-12-01.md. 18 pruebas frontend sin DB, build/tipos/lint, reservas individual/grupal y 8 checks HTTP reales en base sintética existente. No afirmar suite destructiva completa, CI remoto o WCAG certificada.
- El problema de contraste heredado en auth se corrige con foreground explícito sobre tarjetas claras; no representa un tema oscuro completo. Coordinar documentación compartida/rutas físicas con German en VB-25 sin suponer revisión/aprobación suya. No modificar contratos o tickets backend unilateralmente.

### VB-69 — Enlaces públicos para compartir, 2026-12-02

- Reutilizar PublicShare y app/lib/public-share.ts para compartir negocios/servicios. Construir rutas públicas desde origen e ID validado; nunca copiar href actual con query/hash ni incluir reservas, tokens o contactos.
- Compartir nativo puede cancelarse: AbortError es neutro y no dispara copia. Solo anunciar copiado después de la promesa de clipboard; si falta o se deniega, mostrar enlace manual con foco. WhatsApp prepara texto sin destinatario; no envía mensajes automáticamente.
- Controles únicamente con datos públicos válidos. Sin nueva API, cambio de permisos, motor o SDK. Mantener foco tras compartir/copiar y alternativa manual; rel noopener/noreferrer en el enlace externo.
- Evidencia y límites en docs/frontend/VB-69.md; 26 tests frontend sin DB, build/tipos/lint y navegación pública responsive. No confundir transportes simulados de tests con envío real de mensajes ni con verificación del portapapeles del sistema.

### VB-54 — Historial y próxima cita personal, 2026-12-02

- Mis citas reutiliza PersonalAppointmentNavigation y el calendario existente. Buscar próxima compara confirmed/pending desde ahora; anterior incluye historial cancelado antes de ahora. Nunca usar ownerId para consultas personales ni acceder a la agenda privada para completar metadata.
- findPersonalAppointment usa mine/business/state, orden global y limit=1 por estado. Es una búsqueda del más cercano, no sustituye la paginación del mes. Fallos parciales se muestran como error, nunca como vacío o resultado definitivo.
- Mantener hora de Costa Rica, nombres de servicio/negocio, foco en retorno al calendario y alerta de sesión en español. No hay cambios backend, contrato, permisos o motor. Evidencia y límites en docs/frontend/VB-54.md:33 tests frontend, build/tipos/lint,6 checks HTTP reales y navegación responsive en DB sintética.

### VB-52 — Descubrimiento público, 2026-12-02

- app/lib/directory.ts concentra carga paginada y filtros del directorio. No mostrar páginas parciales si falla una; no sustituir la proyección pública del servidor por seguridad en cliente. Provincia reinicia cantón; búsqueda combina todos los términos sin acentos/mayúsculas.
- Limpiar filtros vuelve al buscador; alerta de error recibe foco; reintento conserva filtros y devuelve foco al buscador tras éxito. Usar controles existentes de44px. Páginas públicas conservan enlaces a negocio/servicio y slots públicos; el GET legacy de servicio requiere sesión.
- Evidencia en docs/frontend/VB-52.md:40 tests frontend,8 checks HTTP reales y caída/recuperación de instancia sintética con teclado. VB-16 sigue pendiente de revisión; no se cerró ni se cambiaron contratos/backend. Carga completa del directorio antes de filtros locales conserva la limitación de escala existente.

### VB-53 — Reserva individual y recuperación, 2026-12-02

- Tras409, borrar selección y opciones antes de actualizar slots. Si falla GET, mostrar error/reintento sin formulario con horarios antiguos; no repetir POST automáticamente. Mantener nota y login contextual. Resumen usa inicio/fin/duración/lugar de la API, nunca recalcula disponibilidad.
- Foco de error fuera del formulario condicionado, confirmación en su encabezado y reintento exitoso en título de servicio. accepted del correo significa aceptación del proveedor, no entrega; reserva y resultado de correo siguen independientes.
- Evidencia en docs/frontend/VB-53.md:40 tests de regresión, build/tipos/lint,7 checks HTTP/DB y navegador real con doble clic,409 y reintento. Concurrencia puntual201/409 no equivale a toda la suite backend. VB-16/17 siguen en revisión; no cambiar sus estados ni contratos.

### VB-62 — Responsive y navegación, 2026-12-02

- Acciones del shell y panel tienen mínimo44px. Cerrar navegación tras elegir destino enfoca main incluso en la misma ruta; Escape dentro del menú devuelve foco al botón. No duplicar navegación según rol o viewport.
- Cabecera de negocio y Select deben poder encoger/envolver nombres largos. No ocultar overflow global para simular reflujo. La semana conserva scroll interno etiquetado, con teclado y acceso al día.
- Matriz y límites en docs/frontend/VB-62.md:52 combinaciones sin overflow,40 tests de regresión y build/tipos/lint. Zoom real no corroborado por la herramienta y sigue pendiente humano; viewport pequeño no equivale a verificación de200% ni WCAG. No declarar Done ni cerrar dependencias por estos resultados.

### VB-63 — Teclado, nombres y foco, 2026-12-02

- La vista de día ya no repite las citas en una lista: el timeline escribe el estado cuando no es confirmada y su botón incluye estado/sesión/bloqueo en nombre accesible. MonthGrid conserva grupo nombrado y mover foco no cambia selección.
- AppointmentDetail conserva diálogo nativo y contiene Tab/Shift+Tab en controles visibles habilitados; no interceptar atajos modificados de navegador. Escape cierra y devuelve foco al disparador conectado. Reprobar variante personal y owner al cambiar controles o estados disabled.
- Evidencia en docs/frontend/VB-63.md:45 tests frontend,5 casos nuevos, build/tipos/lint y teclado real. Tres muestras de contraste pasan4.5:1; lector de pantalla, zoom y contraste completo siguen pendientes. No declarar WCAG o Done con SSR ni cerrar VB-62 automáticamente.

### VB-39 — Horario habitual, 2026-12-02

- WeeklyEditor usa weeklyHoursError y generateSlots solo para vista previa de intervalos/duración; la API conserva propiedad/conflictos y guardado transaccional. Ventanas no pueden solaparse aunque los turnos generados no se crucen;24:00 se rechaza según contrato semanal actual.
- Mantener guard sincrónico, carga, datos ante error y foco en alerta incluso si se repite el mismo mensaje. Guardado/restauración de foco usa callbacks existentes de AvailabilityPlanner. No reconstruir motor ni modificar DatedEditor para esta validación.
- Evidencia en docs/frontend/VB-39.md:51 tests,9 checks HTTP/DB y guardado UI con oferta pública CR. Solo fixtures nuevos VB-39; VB-16 sigue en revisión. No confundir estos checks con suite completa backend o concurrencia de edición.

### Instrucciones reemplazadas y VB-40 — 2026-12-03

- Las nuevas instrucciones de la propietaria requieren solicitar aprobación antes de cualquier actualización de Jira, incluidos comentarios, etiquetas y transiciones. Esta regla sustituye la autorización rutinaria documentada en notas anteriores. Preparar evidencia/borrador concreto primero; no interpretar continuar frontend como aprobación de escritura en Jira.
- DatedEditor usa datedSchedulePreview solo para validación/vista previa individual. El conteo de turnos no incluye conflictos/reservas/bloqueos y no promete disponibilidad pública. Reutilizar generateSlots; payload y permisos del servidor se conservan.
- Resumen debe explicar reemplazo semanal de todo el negocio y conservación de reservas/otras aperturas. Mantener errores enfocados y datos al rechazarse; entradas con reservas activas no se editan/eliminan desde UI y servidor409 conserva datos.
- Evidencia y borrador pendientes de aprobación en docs/frontend/VB-40.md:59 tests frontend,9 checks HTTP/DB y controles protegidos en navegador. Jira no se modificó en esta tarea; no cerrar dependencias ni declarar Done.

### VB-41 — Bloqueos y límites inclusivos, 2026-12-03

- ScheduleBlocks reutiliza scheduleBlockRange para convertir final inclusivo de días a medianoche exclusiva siguiente. Por horas conserva el límite exacto; todo se interpreta en CR mediante calendarInstant, no timezone del navegador.
- Guard compartido para alta/retirada, errores enfocados y foco al disparador tras éxito/cancelación. Un bloqueo reduce oferta pública pero conserva reservas y sus notificaciones. Retirada usa soft-delete de la API existente, nunca borra reservas.
- Evidencia en docs/frontend/VB-41.md:67 tests,7 checks reales con bloqueos activos y3 tras retirada. Una fila tras doble clic también depende de idempotencia backend; no afirmar conteo HTTP sin medirlo. Jira solo leído y borrador pendiente de aprobación, igual que VB-40.

### Consulta de cierre Sprint 1 — 2026-12-03

- Lectura Jira del sprint35: VB-19 y VB-21 En curso con ready-for-review; VB-20/VB-125 Por hacer y VB-125 blocked-backend por VB-124, también Por hacer. VB-25 sigue Por hacer: acuerdo FE/BE pendiente. No declarar frontend del Sprint1 cerrado ni confundir tickets candidatos fuera del sprint con su alcance comprometido. Sin escrituras Jira en esta consulta.

### Revisión técnica de cierre frontend — 2026-12-03

- Resultado en docs/frontend/REVISION_SPRINT_1_2026-12-03.md sobre f19ffda: 67 tests, build Webpack/TypeScript correctos y lint con una advertencia previa. VB-19/VB-21 preparados para revisión humana; VB-20/VB-125 incompletos por metadatos personales/históricos pendientes VB-124 y acuerdo VB-25. No afirmar entrega de German inexistente fuera de esta rama; no se consultaron ramas remotas nuevas. Sin escrituras Jira ni cambios funcionales.

### Ejecución autónoma frontend Sprint 1 — 2026-12-04

- El encargo adjunto del 4dic autoriza estados/comentarios de tickets propios frontend del sprint sin aprobación por cada operación; sustituye la pausa del 3dic solo en ese alcance. No cambiar tickets backend, Done, alcance del sprint, merges o despliegues. Las demás escrituras fuera de ese alcance siguen sujetas a aprobación.
- Sprint35 sigue activo; 11 tickets únicos leídos, FE19/21 ya implementados y revalidados;20/125 dependen de124 y acuerdo25. No añadir candidatos fuera del sprint ni rehacer implementaciones para generar trabajo.
- Ejecución en docs/frontend/EJECUCION_SPRINT_1_2026-12-04.md:67 pruebas frontend y101 suite completa (incluye67), PostgreSQL nuevo desechable verificado; build/tipos y lint0errores1previa. Navegador375/768/1280/1440, retorno auth/selección grupal/capacidad0/cancelar y foco revisados, sin nuevas reservas ni sesiones en UI. Sin entrega de backend nueva en esta rama.
- Se conserva rama actual sin nueva implementación. No se creó rama por ticket; el encargo pide rama independiente cuando sea seguro, pero no se requiere para revalidar sin código. La estrategia de próximas implementaciones debe atender la instrucción vigente y el estado del árbol, sin mover cambios ajenos.

### Code review VB-19/VB-21 — 2026-12-04

- Revisión solicitada en misma rama sobre f19ffda y diffs5e585fe/59084db: no se encontraron defectos nuevos accionables atribuibles a estos cambios. Informe docs/frontend/CODE_REVIEW_VB-19_VB-21_2026-12-04.md. No equivale a aprobación humana o Done.
- 14/14 pruebas específicas reejecutadas;67frontend/101total/build/lint/navegador son evidencia del bloque anterior del mismo día, no otra ejecución completa. Sin modificaciones funcionales o Jira en la revisión. Mantener separación de bloqueos VB-124/125 y revisión de formulario/contexto VB-19/21.
- La propietaria autorizó guardar estos informes en la misma rama y preparar un mensaje para German con revisión VB-19/VB-21 y entrega VB-124. El mensaje se entrega en chat para envío manual; no autoriza WhatsApp, push, merge o despliegue.

### Prueba manual local — 2026-12-04

- Para revisión manual se abrió el repositorio en VS Code y se inició npm run dev con la configuración .env local existente, sin seed ni cambios de base. /api/health confirmó conexión PostgreSQL. Usar http://localhost:3000 para conservar origen esperado; no confundir esta instancia de desarrollo con los servidores sintéticos3119 de evidencias previas.

### Calendario web y reserva visual — 2026-12-04

- Nueva solicitud explícita con referencias Apple autoriza presentación frontend en la misma rama, sin ampliar Sprint1 en Jira. BookingCalendar orquesta MonthGrid/CalendarToolbar/TimeSlotPicker/DatePicker, solo slots públicos; Mes/Semana/Día, retorno al mes con foco y resumen lateral real. Cambios visuales compartidos alcanzan agendas owner/personal. No infiere bloqueos o cupos omitidos ni resuelve VB-124/125.
- 2026-12-27: la reserva pública ya no tiene vistas; BookingCalendar une DatePicker bare y TimeSlotPicker (solo horas de un día). BookingSlotList se eliminó.
- timelineLayout es proyección compartida de carriles para citas y oferta, sin mutar datos. TimeSlotPicker lista/timeline usa nombres de radio distintos para que lista oculta no desmarque timeline. Fieldsets relativos contienen legends sr-only y evitan overflow global semanal en móvil; conservar esta contención.
- Evidencia docs/frontend/CALENDARIO_UX_2026-12-04.md:106tests14archivos(incl72FE), build/tipos y lint1previa. DBdestructiva nueva distinta deDBnavegador, reserva sintética35real con1notificación;grupo15dic2/2únicoeventoowner;dobleclickdetalle/Escape/foco yresponsive verificados. Servidor manual3000 continúa; ninguna escritura Jira/backend o despliegue.
- Commit del calendario autorizado expresamente por la propietaria en la misma rama; agrupar implementación, pruebas y evidencia de VB-42/VB-53. No incluye push, merge o despliegue.
- Posteriormente la propietaria autorizó el push de codex/frontend-sprint-1 a origin para revisión de German, incluidos los cambios de calendario ccdeed3. Esta autorización puntual no permite force push, merge, despliegue ni futuras publicaciones automáticas.

## Rediseño petróleo — 17/12/2026

Solicitud directa PO: rama independiente codex/uxui-teal-redesign y checkout aislado. Paleta #08777C/#065B60/#13474C, fondo #F5F9F8; Inter local y Lucide. Esta solicitud sustituye las referencias históricas violeta/lavanda y la rama única para este rediseño. Conservar contratos, permisos y navegación persistente. No publicar ni modificar PR #15. Los módulos inexistentes no se simulan como funciones reales.

- 17/12/2026: corrección local autorizada de esquema en 127.0.0.1:5432/virtual_buddy, backup privado pg_dump y transacción aditiva 0002/0003 con preservación de 16 tablas. 3 usuarios/2 negocios/7 citas intactos; pilotos anteriores true/default nuevos false, sin grants ni precios retroactivos. db push sin diferencias y Prisma regenerado; login Owner real y lecturas de directorio/slots/Mis citas verificadas en localhost:3167. Sin Neon/PR15/seed/roles nuevos. Ver docs/frontend/ESQUEMA_LOCAL_REDIsENO_2026-12-17.md.

- 17/12/2026: recorrido individual real completo en localhost:3167 documentado en docs/frontend/PRUEBAS_REALES_OWNER_CLIENTE_2026-12-17.md. Servicio QA 9304, catálogo 9204, lugar/configuración 1, slots 1/2; reserva 9408 confirmada por cliente y cancelada por Owner, avisos para ambos y métricas CRC 1000 → sin confirmadas. Filas originales comparadas con respaldo sin cambios. Correo sin configurar; .ics no acreditado por herramienta. Sin fuente/Neon/PR15/push/merge.

- 17/12/2026: ajuste al prototipo en codex/uxui-teal-redesign: shell petróleo oscuro, identidad real, Gestión lateral por portal sin duplicar acciones y dashboard reorganizado. Mantener sidebar/navbar presentes desde 768px; móvil colapsable con foco y diálogos conservados. 444 pruebas frontend, build/tipos y lint0errores. Evidencia docs/frontend/SIDEBAR_PROTO_2026-12-17.md. Sin datos/API/Neon/PR15/push.

- Commit local autorizado del rediseño y sus dependencias visuales, incluido el menú oscuro y distribución del prototipo. Mantener codex/uxui-teal-redesign sin push y PR #15 intacto; validación vigente: 444 pruebas frontend, build/TypeScript correctos y lint sin errores (una advertencia previa).

### Indicadores para decidir — 2026-12-29

- Estadísticas usa `GET /owner/insights` (horas libres, clientes que no han vuelto, cancelaciones y servicios que más dejan) mediante `useOwnerInsights` en OwnerInsights.tsx. Contrato en API_CONTRACTS.md; `listFreeTime` reutiliza `availableSlots`: no crear otro cálculo de disponibilidad.
- Inicio no pide estos datos. Horas libres mira solo hacia adelante; no presentarla como ocupación histórica, que sigue sin medirse. No afirmar que un cliente asistió: solo se conoce la cita confirmada.

### Recordatorios por WhatsApp — 2026-12-29

- Apagados salvo `WHATSAPP_REMINDERS=on` con token e ID de número. Guía y borrador de privacidad en docs/RECORDATORIOS_WHATSAPP.md. No encender sin el texto legal aprobado y publicado.
- `sendAppointmentReminders` reclama cada fila de `appointment_reminders` (única por cita y hora) antes de enviar. Una respuesta dudosa no se repite: es preferible perder un aviso que duplicarlo. No registrar teléfonos ni textos.
- El permiso vale para el número aceptado. Si cambia `reminderConsentText`, cambiar `reminderConsentVersion`.
- `WhatsappReminders` no muestra nada con la función apagada. No ponerlo en Mis citas.
- Las pruebas sustituyen `fetch`; nunca deben llegar a graph.facebook.com.

### Iconos de acción y colores de estado — 2026-12-29

- Reglas de la propietaria en CONSTITUTION.md: editar lápiz (`edit`), borrar o quitar basurero (`remove`), bloquear círculo con línea (`block`); confirmado verde, pendiente amarillo (`pending-*`), cancelado o rechazado naranja (`cancelled-*`), bloqueado rojo (`blocked-*`). Usar `tones`/`eventTone` y AppIcon; no escribir estos colores a mano.
- Los estados van en color liso, sin rayas. Los iconos generales son neutrales: servicio es una etiqueta (`services`), nunca un oficio.

### Disponibilidad en pestañas — 2026-12-29

- «Configurar horario» usa `WeekInspector`: muestra la semana, un día o un intervalo según `selection` (estado de `WeeklyEditor`). Totales y grupos salen solo de `describeWeek`; la barra de guardar muestra únicamente el estado de los cambios. Con `onSelect`, `WeeklyHoursGrid` elige al tocar (arrastrar marca o borra), crece con la página sin desplazamiento propio y abre una hora antes de la primera configurada. Una hora corregida que no es válida queda en `pending` y bloquea Guardar. Bajo `xl` el inspector se despliega sobre la barra (`.week-inspector`). La cuadrícula lleva tramos con contorno en `WeeklyHoursGrid` cuando la semana es editable. Al elegir horas, las medias horas se ven siempre (sin botón ni interruptor), en formato «2:00 pm» y con las horas completas más oscuras (`spokenTime`): decisión de la propietaria para toda Disponibilidad.
- El calendario del negocio (Agenda y pestaña Calendario) muestra las horas de atención de cada día desde hoy con `attentionHours`: horario habitual, fechas agregadas y bloqueos. Sin ellas un mes sin citas parecía no tener horario. Nunca en Mis citas.
- «Bloquear tiempo» es `BlockEditor` (encargo de la propietaria, 29/12/2026): un calendario con Año, Mes, Semana y Día (`BlockViews`), sin panel lateral ni tipos de bloqueo. Seleccionar → revisar en la barra inferior → «Guardar bloqueos». Nada se guarda al seleccionar.
- El borrador (`useBlockDraft`, con deshacer y rehacer) es una lista de tramos en minutos de reloj de Costa Rica (`block-selection.ts`, `app/lib/block-ranges.ts`); las cuatro vistas lo comparten. `useCalendarSelection` resuelve clic, doble clic, arrastre, Mayúsculas y pulsación prolongada: una celda nueva solo necesita `cellProps`. El doble clic abre y restaura lo que había antes del primer clic.
- La barra inferior (`late-bar`) espera 0,4 s y se oculta al arrastrar: si tapa los días, corta el gesto. No quitarlo.
- Se guarda todo junto: POST schedule-block con `blocks`, antes con `dryRun`. Con citas dentro, el servidor responde 409 salvo `keepReservations`; nunca se cancelan. Desde 7 días también pide confirmar. «Deshacer» usa DELETE con `ids`. `ScheduleBlock.reason` es privado del negocio: no incluirlo en respuestas públicas ni en correos.
- La pestaña Calendario es `AppointmentCalendar` (`bare`), la misma Agenda: no crear otro calendario de consulta. Lo configurado del día elegido se edita debajo.
- La revisión antes de publicar varias fechas es una pregunta de `confirmAction`, no un panel en la página: el borrador sigue detrás y los errores se muestran en la ventana.
- «Eliminar horario» (DELETE weekly) quita todas las horas semanales del negocio, también las antiguas por servicio, para que no vuelvan a regir; conserva citas, fechas agregadas y bloqueos. Sin horario guardado el botón es «Limpiar horas» y solo vacía el borrador.
- El horario habitual también se guarda sin servicio ni lugar: `serviceIds: null` y `venueId: null` en PUT weekly, con filas `managed`. Usar `isManaged` para distinguirlo de las horas antiguas por servicio; nunca mirar solo `venueId`. Un servicio creado después no entra solo: hay que volver a guardar el horario.
- «Agregar fechas» guarda sin servicio ni lugar (`serviceId`/`venueId` null, solo INTERVALS). Requiere `prisma/proposals/0009_open-availability.sql` antes de desplegar.
- POST GROUP acepta varias fechas: un evento por día con cupos propios, todo o nada. PUT sigue siendo de una fecha. Ambos cambios del servidor esperan la revisión de German.
- Estructura común: toda pantalla con menú usa `PageLayout`, `PageHeader`, `PageToolbar` y `PageFooter` (`app/components/layout/PageLayout.tsx`; reglas en DESIGN_SYSTEM.md). Las migas salen de `trailFor` en AppLayout y `PageCrumb`; el perfil está en `AccountMenu`. No hay botón «Nueva cita» porque esa función no existe.
- En Reservas, el estado y el buscador filtran las citas ya cargadas de las fechas visibles (`filterBusinessEvents`); no consultan otra vez el servidor. En Estadísticas, los períodos solo cambian «Resultados del período».
- Estilo visual: los tokens de color, sombra y letra están en `app/globals.css` y sus reglas en «Refinamiento visual» de DESIGN_SYSTEM.md. Las variantes `personal` de AppointmentCalendar, AgendaDay y TimeGrid conservan la composición de «Mis citas».
- Reserva pública: elegir una hora nunca envía. Solo «Confirmar cita», dentro de la fila elegida, llama a `book()`; la pantalla no usa `<form>` para que Enter sobre una hora no confirme. El servidor vuelve a validar el horario en la transacción: 409 borra la elección y recarga; los demás errores la conservan.
- La proyección pública (`publicBusinessSelect`) incluye `priceAmount` (texto) y `currency` de cada servicio, que ya eran públicos en su página de reserva. Portada con foto, logotipo, descripción e imagen de servicio no existen en el esquema: no simularlos en la interfaz.

### Nota y resultado de la reserva con SweetAlert2 — 2026-12-29

- `sweetalert2` 11.26.26 (versión exacta) entra solo por `app/components/ui/swal.ts`. La página de reserva ya no tiene campo de nota; `book` es el único POST y `confirmBooking` comparte la solicitud en curso si la acción se repite.
- `title` y `html` de SweetAlert2 interpretan HTML: usar solo textos fijos ahí. En jsdom no usar `titleText` (depende de `innerText`).
- La protección del doble clic va en `willOpen` y el teclado escucha en la ventana; con `didOpen` y la opción por defecto, un segundo clic rápido cerraba el diálogo o anulaba Escape.
- La nota se conserva al cancelar, ante un error y al actualizar horarios, pero no al salir a iniciar sesión.

### Encabezado de reserva — 2026-12-29

- BookingHeader muestra negocio y servicio. `listBookingStarts` añade `businessId` y `coverColor` a `data.service` (aditivo, sin datos privados); pendiente de revisión de backend. El logotipo no existe en el esquema: se usan iniciales y color.
- «Cambiar servicio» enlaza a `/businesses/{id}#business-services`; el perfil lleva el foco a esa sección cuando termina de cargar.

### Refrescar conserva el lugar — 2026-12-29

- `useUrlPlace` (`app/lib/url-place.ts`) guarda en la dirección la sección del Panel y de Administración (`seccion`), la pestaña de Explorar (`ver`) y la vista y el día de Agenda, Reservas, Mis citas y la reserva (`vista`, `dia`). Usarlo para una sección nueva en vez de `useState`; el nombre de cada valor en la dirección es estable.
- Reemplaza el historial, no lo añade: «Atrás» conserva su comportamiento y no salta los avisos de borrador. Cambiar de sección o de negocio retira `vista` y `dia`.
- No guardar ahí búsquedas, notas, contactos ni borradores. El valor de la dirección no da permisos.
- En pruebas con jsdom, la dirección persiste entre casos: restablecerla en `beforeEach`.

## Customizable owner home — 2026-12-29

- Inicio lives in app/components/dashboard/home/. Personal layout is stored per
  user and business (`dashboard_preferences`); logo, banner and brand colour
  belong to the business. Rules in DESIGN_SYSTEM.md, contracts in API_CONTRACTS.md.
- Images are stored in PostgreSQL (`business_images`), already optimised by the
  browser (app/lib/image-file.ts). apiEndpoint skips the JSON body check only for
  the PUT image route and measures the file instead; proxy.ts leaves that route's
  cache headers alone. Never expose banner fields in public projections.
- Run prisma/proposals/0010_dashboard.sql before deploying this version.
- Server messages reach the UI only when listed in app/lib/api/error-messages.ts.
- The preference cache in BusinessDashboard only avoids a flash; the server wins.
- Edit mode must look like normal mode: controls are absolutely positioned and
  card content is `inert`. Sizes are changed only from each card's menu.
- The drawer pushes the page from 1280px and is a bottom sheet below that.

## Appointments created by the business — 2026-12-29

- One reservation system: `createAppointment` (app/lib/create-appointment.ts) is the
  only place that inserts an appointment, for clients and for the business. Never
  add a second path or skip its lock and availability check.
- An appointment has exactly one person: `userId` (account) or `externalClientId`
  (`external_clients`, private to one business). The CHECK `appointments_one_client`
  enforces it (`npm run db:constraints`). `userId` can be null: use `personName` and
  `clientKey` from app/lib/appointment-client.ts, never `row.user.name`.
- `origin` says who created it, `bookingSource` through which channel, `createdById`
  and `updatedById` which account. None of them is a status.
- `internalNote`, `bookingSource`, `createdById` and `updatedById` are private to the
  business. Any query that returns whole appointment rows to someone else must use
  `omit: privateAppointmentFields` (app/lib/booking.ts). `description` is the client's
  own message, a different field.
- Accounts the business does not know are found only by their complete email, with a
  rate limit; ids work only for known clients. Never add a partial account search,
  and never link an external client to an account automatically.
- External clients get no in-app notice, email or WhatsApp reminder. Never claim in the UI that they did.
- NewAppointmentDrawer is the only form; the dashboard page mounts it. CreateLayer
  sits below the appointments, so pressing or dragging never edits one.
- Run prisma/proposals/0012_owner-appointments.sql together with this code: the
  previous version requires a non-null `userId`.
- The panel follows the owner's reference (2026-12-29): 584px drawer, one scroll, paired
  fields (new-appointment/fields.tsx), one picker open at a time below its row, and the
  submit button stays disabled while `missingFields` names what is left in the footer.
  Recent accounts come from the owner's latest appointments; never list other accounts.

### Sistema global de avisos con SweetAlert2 — 2026-12-29

- `app/components/ui/alerts.ts` es la única entrada para confirmar, cargar, avisar un éxito o un error. Reglas de uso en DESIGN_SYSTEM.md («Diálogos con SweetAlert2»). `ConfirmDialog` y `BlockDialog` ya no existen; no recrearlos.
- Quien llama actualiza la pantalla y luego muestra el éxito. No volver a llamar a la API ni a `onSave` dentro de `request`. Mover el foco solo después de `await showSuccess(...)`.
- `UpdateStatus` (agenda) devuelve el `ApiResult`; ya no hay `actionError`. Un 401 no muestra aviso: lo atiende AppLayout. En login, registro y contraseña, `showServiceFailure` avisa solo lo que no depende de lo escrito.
- `title` es siempre un texto fijo; los datos de personas van en `text` o `details`.
- Pruebas: usar `tests/helpers/alerts.ts` (`ask`, `press`, `accept`, `escape`, `toast`). SweetAlert2 devuelve el foco 100 ms después de cerrar y el ayudante ya lo espera.

### Apariencia Claro, Oscuro y Sistema — 2026-12-29

- `app/lib/theme.ts` es la única fuente de estado (`preference` y tema resuelto) y `app/components/theme/use-theme.ts` la usa en React. El selector existe solo con sesión: icono del encabezado (`ThemeSwitcher`) y Mi perfil (`AppearanceSettings`). No ponerlo en portada, acceso, registro ni contraseña.
- La preferencia es de la cuenta: `users.theme`, se lee en `auth/me` y se guarda con `PUT /api/v1/appearance`. localStorage guarda solo la última vista en ese navegador, sin id ni datos de la cuenta, y no se borra al cerrar sesión: de ahí la toman las pantallas sin sesión. Al entrar manda la de la cuenta; si nunca eligió, Claro.
- `themeScript` corre en el `<head>` antes de pintar y sigue la misma regla que `currentTheme()`: cambiar uno obliga a cambiar el otro (`tests/frontend-theme.test.ts` los compara).
- Run `prisma/proposals/0013_user-theme.sql` (additive) before deploying: `auth/me` and login read that column.
- Colores y reglas en DESIGN_SYSTEM.md («Apariencia»).

### Idiomas: español e inglés — 2026-12-29

- Todo está en `app/lib/i18n/`. El texto en español es la clave: `t("Hola, {name}", { name })`; el inglés va en `en.ts`. Cada texto nuevo necesita su línea ahí (`tests/i18n.test.ts` lo exige) y debe ser una frase completa: no armar frases con pedazos ni plurales con `s`.
- No llamar a `t` al cargar un módulo, porque el idioma aún no se conoce: en una constante usar `msg("…")` y `t(x)` al mostrarla, o un getter. En páginas, layouts y `generateMetadata` de servidor va antes `await loadLocale()`; sin eso salen en español.
- Fechas con `dateFormat(options)` y números con `formatLocale()`, nunca `Intl` con `"es-CR"` fijo. La hora sigue siendo la de Costa Rica.
- Idioma: cookie `vb-locale`; sin ella, el del navegador (español salvo que prefiera inglés). Con cuenta manda `users.locale` (`PUT /api/v1/language`, se lee en `auth/me`). Cambiarlo recarga la página. Selector «ES | EN» solo sin sesión (`LanguageSwitch`); con sesión, Mi perfil.
- No se traducen lo que escriben los negocios, los títulos de avisos guardados en la base (se reconocen por su texto en `notifications.ts`) ni los textos legales, que avisan que solo están en español.
- Etapa 1 lista: portada, acceso, explorar, reservar, Mis citas, menú, perfil, avisos y errores de la API. Etapa 2 lista: todo el panel del negocio (los días usan `dayWord`, en minúscula solo en español; `widgetCategories` y `unavailable` de `owner/overview` llevan `msg` y se traducen al mostrarse). Etapa 3 lista: ayuda (también su buscador, con palabras de relleno por idioma en `help.ts`), administración y correos. No poner `lang="es"` fijo en pantallas traducidas: el lector de pantalla las leería mal.
- Correos: cada persona recibe su copia en su `users.locale` (sin elegir, español), no en el idioma de quien hizo la solicitud. `sendEmails(key, recipients, write)` ejecuta `write` una vez por persona dentro de `inLocale`; ahí se usa `t` y nada asíncrono. Lo que se guarda en la base sigue en español con `inLocale("es", …)`, porque `notifications.ts` lo lee. Los recordatorios por WhatsApp siguen en español: dependen de la plantilla aprobada en Meta.
- Run `prisma/proposals/0014_user-locale.sql` (additive) before deploying: `auth/me` reads that column.

### iPad y pantallas táctiles — 2026-12-29

- El tamaño compacto del panel depende del puntero, no solo del ancho: un iPad horizontal mide más de 1024 px y se toca con el dedo. Para compactar un control usar `lg:pointer-fine:min-h-9`, no `lg:min-h-9`; `--app-control` ya lo hace. Con `pointer: coarse` los campos usan 16 px para que Safari no acerque la pantalla.
- Revisado con WebKit y pantalla táctil simulada, sin guardar datos: 744, 820 y 1024 en vertical; 1133, 1180 y 1366 en horizontal, y 507 (pantalla dividida). Sin desbordes. Falta un iPad real. Las horas de la semana en «Bloquear tiempo» miden 26 px de alto en todos los tamaños.

### Inicio de sesión ilustrado — 2026-12-29

- `/login` y `/register` usan `LoginShell` (diseño pedido por la propietaria con una imagen). Las pantallas de contraseña siguen en `AuthShell`.
- El panel petróleo es igual en claro y oscuro: fija `data-theme="dark"` y sus colores en `login.module.css`. No poner colores sueltos en los campos o avisos.
- `LoginIllustration` es un SVG propio y decorativo, sin textos ni datos. Desde 768 px se ve a la izquierda del formulario; en celular queda solo el formulario.
- Formulario sencillo: etiquetas visibles, sin ondas, sin punteado y sin segundo botón. `Input` acepta `icon`.
