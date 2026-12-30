-- Apariencia elegida por cada cuenta: light, dark o system. Aditivo: vacío significa «sin elegir».
-- Aplicar antes de publicar el código que la lee.
BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS theme VARCHAR(10);
COMMIT;
