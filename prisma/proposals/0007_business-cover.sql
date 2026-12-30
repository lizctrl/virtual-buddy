-- Aditivo: portada opcional del negocio. Los existentes quedan con el color de Virtual Buddy, sin dibujo ni frase.
BEGIN;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "coverColor" VARCHAR(20);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS "coverArt" VARCHAR(20);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS tagline VARCHAR(80);
COMMIT;
