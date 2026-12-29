-- Every appointment is for exactly one person: an account or an external client of the business.
-- Prisma cannot declare this CHECK; `db push` leaves it in place. Run with `npm run db:constraints`.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appointments_one_client') THEN
        ALTER TABLE appointments ADD CONSTRAINT appointments_one_client CHECK (("userId" IS NULL) <> ("externalClientId" IS NULL));
    END IF;
END $$;
