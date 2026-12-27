# Commercial migration rehearsal — verified locally

Date: 2026-12-15. Baseline: `bd100e4:prisma/schema.prisma`. Proposal: `prisma/proposals/0002_commerce.sql`.

Root executed the rehearsal successfully against the newly created disposable local database `vb_commerce_migration_20261215_test`. No shared database or `.env` was modified. The historical schema from bd100e4 was pushed before loading synthetic historical fixtures; then the proposed additive SQL was applied once.

Verified results:

- Three appointments (confirmed, pending, cancelled) retained the identical SHA-256 fingerprint of their original fields.
- Both historical businesses retained pilot access, including the inactive business; public state filters still apply.
- New businesses default to no pilot access.
- Historical creation dates remain NULL and appointment origins LEGACY_UNKNOWN.
- No roles, authorizations, plans, subscriptions or payments were automatically created.
- A grant naming a different owner was rejected by the composite foreign key.
- Read-only Prisma schema diff: exit 0, `No difference detected`.

This proves the synthetic transition, not backup restoration or compatibility with uninspected remote data. Production migration remains pending review, backup and authorization.

Prepared local artifacts (not repository source):

- `/private/tmp/vb-commerce-rehearsal-create.cjs`: validates a localhost connection, creates a fresh `vb_commerce_migration_20261215_test` database (or a timestamped alternative if that name already exists), and writes its connection to a mode-0600 temporary environment file. It never resets or drops an existing database.
- `/private/tmp/vb-commerce-rehearsal-baseline.prisma`: historical schema from the stated commit.
- `/private/tmp/vb-commerce-rehearsal-fixtures.cjs`: requires a dedicated local rehearsal database. `seed` refuses any database with existing users, writes synthetic historical owner/client/business/catalog/service rows and three appointments, and records a SHA-256 fingerprint of all original appointment fields. `verify` compares history, checks pilot defaults and unknown historical fields, proves no grants/plans/payments were seeded, and tests that the composite foreign key rejects a cross-owner grant.

Run in repository root, sequentially, checking each result before continuing:

```bash
node --env-file=.env /private/tmp/vb-commerce-rehearsal-create.cjs
node --env-file=/private/tmp/vb-commerce-rehearsal.env node_modules/prisma/build/index.js db push --skip-generate --schema /private/tmp/vb-commerce-rehearsal-baseline.prisma
node --env-file=/private/tmp/vb-commerce-rehearsal.env /private/tmp/vb-commerce-rehearsal-fixtures.cjs seed
node --env-file=/private/tmp/vb-commerce-rehearsal.env node_modules/prisma/build/index.js db execute --file prisma/proposals/0002_commerce.sql --schema prisma/schema.prisma
node --env-file=/private/tmp/vb-commerce-rehearsal.env /private/tmp/vb-commerce-rehearsal-fixtures.cjs verify
```

For the final read-only schema comparison, use the temporary environment connection with `prisma migrate diff --from-url <temporary DATABASE_URL> --to-schema-datamodel prisma/schema.prisma --exit-code`. Pass that URL programmatically from the temporary environment into the subprocess, not through shell output, chat, source control or a command containing a literal credential. Expected exit code: 0 and no schema changes. PostgreSQL-specific CHECK constraints may not be represented by Prisma; review any discrepancy rather than applying a generated diff automatically.

Acceptance evidence above was collected by root on 2026-12-15. No production migration was run.
