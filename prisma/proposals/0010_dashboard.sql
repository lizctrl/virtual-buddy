-- Aditivo: logo y banner del negocio, y preferencias de Inicio por persona y negocio. No cambia filas existentes.
BEGIN;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "logoVersion" VARCHAR(16);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "bannerVersion" VARCHAR(16);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "bannerStyle" VARCHAR(20);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "bannerX" INTEGER;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "bannerY" INTEGER;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "bannerZoom" INTEGER;
CREATE TABLE IF NOT EXISTS business_images (
 id SERIAL PRIMARY KEY,
 "businessId" INTEGER NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 kind VARCHAR(10) NOT NULL,
 mime VARCHAR(20) NOT NULL,
 data BYTEA NOT NULL,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "business_images_businessId_kind_key" ON business_images ("businessId", kind);
CREATE TABLE IF NOT EXISTS dashboard_preferences (
 id SERIAL PRIMARY KEY,
 "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "businessId" INTEGER NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 settings JSONB NOT NULL,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "dashboard_preferences_userId_businessId_key" ON dashboard_preferences ("userId", "businessId");
COMMIT;
