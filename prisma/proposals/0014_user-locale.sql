-- Idioma elegido por cada cuenta: es o en. Aditivo: vacío significa «sin elegir».
-- Aplicar antes de publicar el código que lo lee.
BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locale VARCHAR(5);
COMMIT;
