-- Aditivo: contacto público opcional. Los negocios existentes quedan sin número.
BEGIN;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(15);
COMMIT;
