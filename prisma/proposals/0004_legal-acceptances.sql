-- Aditivo: registra qué versión de cada texto legal aceptó cada cuenta y cuándo.
-- Las cuentas anteriores quedan sin registro; nunca se inventa una aceptación.
BEGIN;
CREATE TABLE IF NOT EXISTS legal_acceptances (
 id SERIAL PRIMARY KEY,
 "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 document TEXT NOT NULL,
 version TEXT NOT NULL,
 "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "legal_acceptances_userId_document_version_key" ON legal_acceptances("userId", document, version);
COMMIT;
