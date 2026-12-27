# Commercial P0 setup — pending release approval

No shared database has been changed and no real SuperAdmin account has been provisioned. The approved TI email remains pending. No plans or prices are seeded.

## Schema and legacy pilot

`prisma/proposals/0002_commerce.sql` is an additive, transactional SQL proposal generated from schema at `bd100e4`. It is outside automatic migrations. Do not apply it blindly or use `db push` for the production transition: that would give historical businesses the new default `pilotAccess=false` instead of preserving the approved accompanied pilot.

Before release, compare the target schema with the baseline, make a restorable backup and rehearse this exact SQL against a disposable copy. Review resulting counts and booking history. Apply only after operator approval, using the intended database connection for that command, without modifying `.env`. Do not apply twice. The script temporarily adds the pilot column with `true` for rows present in the transaction, then immediately changes its default to `false`. New businesses receive no pilot exemption. Historical user/business creation dates remain unknown (`NULL`); appointment origin remains `LEGACY_UNKNOWN`.

After approved schema application regenerate the client and restart the application. Production deployment and database migration must be coordinated: the new code requires the new tables/columns. Rollback planning must preserve commercial records; do not drop these tables or reset the database.

The composite owner authorization foreign key prevents a grant from authorizing a business owned by a different user. Ownership transfers are outside P0. Pilot access is not a platform role. Activation replaces pilot access with an explicit grant and subscription. Suspension, cancellation or owner revocation removes pilot access. None cancels appointments.

## First SuperAdmin: separate TI account

1. Obtain approval for the dedicated TI email. Do not promote an existing owner account.
2. Register that new account through the normal HTTPS registration flow. The operator never supplies passwords in the bootstrap command, chat or source control.
3. Inspect the target connection and run the script in dry-run mode:

   `node --env-file=.env scripts/bootstrap-superadmin.mjs --email <approved-ti-email>`

4. After checking the displayed host/database and the exact account, the authorized database operator can append `--apply`. This creates a `SUPER_ADMIN` grant for that already registered active account and an audit entry. It creates no user and prints no credentials. A repeated application for the same active grant is a no-op. A historical account without a known creation date or an account with business ownership is rejected. The operator must use database credentials restricted to authorized administration; the script is not a public endpoint.

Do not execute the apply command until the TI email and target environment are approved. It has not been executed during development.

## API contracts and limits

JSON contracts live in `app/lib/commerce-types.ts`. Both routes require a cookie session; `/admin/commerce` additionally reloads an active database SuperAdmin grant. Every mutation rechecks the grant inside its transaction. There is no public role parameter or role assignment endpoint.

- `GET /api/v1/commerce`: current capabilities and the signed-in user's latest 50 activation requests.
- `POST /api/v1/commerce`: `{name, description, cantonCode?}`; records a pending activation request. It never grants ownership or creates a public business. A repeated pending name for the same account reuses the request.
- `GET /api/v1/admin/commerce`: current counts, exact recurring revenue by currency and safe lists (latest 50 plus totals). Optional `from`/`to` are UTC dates `YYYY-MM-DD`, inclusive/exclusive, affecting cash and reservation counts only. MRR/ARR are current snapshots, not historical curves.
- `POST /api/v1/admin/commerce`: discriminated `action` from the type contract: `plan`, `payment`, `verifyPayment`, `activate`, `suspend`, `cancel`, `revokeOwner`, `resume`.

Plans specify positive decimal text, a three-letter uppercase currency and 1–12 months. Manual payment amounts must exactly match the selected plan's amount and currency before activation. References are unique per method, idempotency keys are globally unique, and verified payments are consumed once under the global commercial transaction lock. The owner transaction lock matches booking, serializing access revocation with booking. All commercial mutations append an audit record with before/after context; there is no audit editing/deletion API.

Periods are explicit ISO timestamps with a timezone. Their end must match the plan's calendar-month duration (clamped to the month's final day) and be in the future. Advance renewal of an active subscription requires the same plan and a contiguous period; it extends the end while preserving current access. Other plan changes wait until the previous period ends. Expiration is enforced at read/booking time, without relying on a scheduled task.

`owner` capability permits account management/history for authorized owners even after subscription expiration. Commercial booking availability separately requires a current subscription (or approved legacy pilot). Booking remains free for clients. No service price or owner income is invented: service revenue remains unavailable until a separate pricing/payment contract exists. Platform MRR is subscription amount divided by its interval months; ARR is MRR × 12. Cash is verified manual payments by paid date. Currencies are never added together. No automatic tax, FX, refunds, proration, bank verification or card charging exists in this P0.

## Release gates still required

- Local regression and SQL transition rehearsal passed; repeat against the approved staging configuration before release.
- User-approved TI identity; manual bootstrap in the intended environment.
- User-approved real plans, currencies and prices configured by TI.
- Backups and tested restoration, secure hosting/environment, monitoring, final human review.
- Individual review and removal of historical pilot exemptions.

`resume` restores only a suspended subscription whose paid period is current and whose owner authorization remains active. It requires a reason and audit entry; it does not extend dates, consume another payment or restore a revoked grant.
