-- Aditivo: citas que agenda el negocio y clientes sin cuenta. Conserva todas las citas existentes.
-- "userId" deja de ser obligatorio; la restricción final exige exactamente un cliente por cita.
-- Una versión anterior de la app no sabe leer citas sin "userId": desplegar el código junto con este archivo.
BEGIN;
CREATE TABLE IF NOT EXISTS external_clients (
 id SERIAL PRIMARY KEY,
 "businessId" INTEGER NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 name VARCHAR(100) NOT NULL,
 phone VARCHAR(50),
 email VARCHAR(254),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "external_clients_businessId_idx" ON external_clients ("businessId");
ALTER TABLE appointments
 ADD COLUMN IF NOT EXISTS "externalClientId" INTEGER REFERENCES external_clients(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 ADD COLUMN IF NOT EXISTS "createdById" INTEGER REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
 ADD COLUMN IF NOT EXISTS "updatedById" INTEGER REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
 ADD COLUMN IF NOT EXISTS "bookingSource" VARCHAR(20),
 ADD COLUMN IF NOT EXISTS "internalNote" VARCHAR(1000);
CREATE INDEX IF NOT EXISTS "appointments_externalClientId_idx" ON appointments ("externalClientId");
ALTER TABLE appointments ALTER COLUMN "userId" DROP NOT NULL;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appointments_one_client') THEN
  ALTER TABLE appointments ADD CONSTRAINT appointments_one_client CHECK (("userId" IS NULL) <> ("externalClientId" IS NULL));
 END IF;
END $$;
COMMIT;
