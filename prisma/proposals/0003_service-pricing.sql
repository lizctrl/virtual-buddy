-- Aditivo: las citas anteriores quedan sin precio, nunca se rellenan con la tarifa actual.
BEGIN;
ALTER TABLE services ADD COLUMN IF NOT EXISTS "priceAmount" DECIMAL(18,4);
ALTER TABLE services ADD COLUMN IF NOT EXISTS currency VARCHAR(3);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS "priceAmount" DECIMAL(18,4);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS currency VARCHAR(3);
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='services_price_pair') THEN
  ALTER TABLE services ADD CONSTRAINT services_price_pair CHECK (("priceAmount" IS NULL AND currency IS NULL) OR ("priceAmount" IS NOT NULL AND currency IS NOT NULL AND "priceAmount">=0 AND currency ~ '^[A-Z]{3}$'));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='appointments_price_pair') THEN
  ALTER TABLE appointments ADD CONSTRAINT appointments_price_pair CHECK (("priceAmount" IS NULL AND currency IS NULL) OR ("priceAmount" IS NOT NULL AND currency IS NOT NULL AND "priceAmount">=0 AND currency ~ '^[A-Z]{3}$'));
 END IF;
END $$;
COMMIT;
